import { and, eq, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  accounts,
  assets,
  banks,
  categories,
  transactions,
} from '~~/server/db/schema'

const txDay = sql<string>`to_char(${transactions.date} at time zone 'UTC', 'YYYY-MM-DD')`

const WEEK_MS = 7 * 86_400_000
const weekOf = (iso: string) => Math.floor(Date.parse(iso) / WEEK_MS)

// older than a year: one point per week is plenty for the chart
const thinOutHistory = (points: { date: string; value: number }[]) => {
  const cutoff = new Date()
  cutoff.setFullYear(cutoff.getFullYear() - 1)
  const cutoffIso = toIsoDay(cutoff)
  return points.filter(
    (p, i) =>
      p.date >= cutoffIso ||
      !points[i + 1] ||
      weekOf(points[i + 1]!.date) !== weekOf(p.date)
  )
}

type AccountRow = { account: AppAccount; bankName: string | null }
type AccountSums = {
  accountId: string | null
  balance: string
  income: string
  expense: string
}

const toAccountStats = (
  rows: AccountRow[],
  sums: AccountSums[]
): AccountStats[] => {
  const byAccount = new Map(sums.map((r) => [r.accountId, r]))
  return rows.map(({ account: acc, bankName }) => {
    const sum = byAccount.get(acc.id)
    return {
      id: acc.id,
      name: acc.name,
      type: acc.type,
      bank: bankName,
      isActive: acc.isActive,
      endDate: acc.endDate ? utcDay(acc.endDate) : null,
      balance: toNum(sum?.balance),
      incomeSum: toNum(sum?.income),
      expenseSum: toNum(sum?.expense),
    }
  })
}

const investmentStructure = (
  userAssets: Pick<AppAsset, 'id' | 'type' | 'value'>[],
  costBasis: Map<string, number>
) => {
  const valued = userAssets.map((a) => {
    const cost = costBasis.get(a.id) ?? 0
    return { type: a.type, value: assetValue(a, cost), cost }
  })
  const byType = new Map<AppAssetType, number>()
  for (const a of valued)
    if (a.value > 0) byType.set(a.type, (byType.get(a.type) ?? 0) + a.value)
  const withCost = valued.filter((a) => a.cost > 0)
  return {
    count: userAssets.length,
    byType: [...byType].map(([type, value]) => ({ type, value })),
    costBasis: sumBy(withCost, (a) => a.cost),
    gain: sumBy(withCost, (a) => a.value - a.cost),
  }
}

// cash day by day plus the assets' latest valuations; today is the live value
const netWorthHistory = (
  dayDeltas: { day: string; delta: string }[],
  snapshots: Awaited<ReturnType<typeof snapshotRows>>,
  netWorth: number
) => {
  const deltaByDay = new Map(dayDeltas.map((r) => [r.day, toNum(r.delta)]))
  const snapsByDay = groupBy(snapshots, (s) => s.date)
  const days = [...new Set([...deltaByDay.keys(), ...snapsByDay.keys()])].sort()
  const invest = runningTotal()
  let balance = 0
  let investments = 0
  const history = days.map((day) => {
    balance += deltaByDay.get(day) ?? 0
    for (const s of snapsByDay.get(day) ?? [])
      investments = invest(s.assetId, toNum(s.value))
    return { date: day, value: roundTo(balance + investments) }
  })

  const today = todayIso()
  const past = history.filter((p) => p.date < today)
  if (history.length) past.push({ date: today, value: roundTo(netWorth) })
  return thinOutHistory(past)
}

export const getDashboardStats = async (
  user: UserScope
): Promise<DashboardStats> => {
  const byUser = user.own(transactions)

  const [
    userAccounts,
    accountSums,
    categorySums,
    dayDeltas,
    debtors,
    userAssets,
    costBasis,
    snapshots,
  ] = await Promise.all([
    db
      .select({ account: accounts, bankName: banks.name })
      .from(accounts)
      .leftJoin(banks, eq(accounts.bankId, banks.id))
      .where(user.own(accounts)),
    db
      .select({
        accountId: transactions.accountId,
        balance: sql<string>`sum(${balanceDeltaSql})`,
        income: sumIf(TRANSACTION_TYPES.INCOME),
        expense: sumIf(TRANSACTION_TYPES.EXPENSE),
      })
      .from(transactions)
      .where(byUser)
      .groupBy(transactions.accountId),
    db
      .select({
        categoryId: categories.id,
        name: categories.name,
        type: transactions.type,
        total: sql<string>`sum(${transactions.amount})`,
      })
      .from(transactions)
      .innerJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(byUser, isIncomeOrExpense))
      .groupBy(categories.id, categories.name, transactions.type),
    db
      .select({
        day: txDay,
        delta: sql<string>`sum(${balanceDeltaSql} + ${unvaluedTradeSql(user)})`,
      })
      .from(transactions)
      .where(and(byUser, isNotLoan))
      .groupBy(txDay),
    listDebtors(user),
    db
      .select({ type: assets.type, value: assets.value, id: assets.id })
      .from(assets)
      .where(user.own(assets)),
    getAssetsCostBasis(user),
    snapshotRows(user),
  ])

  const accountStats = toAccountStats(userAccounts, accountSums)
  const totalBalance = sumBy(accountStats, (a) => a.balance)
  const totalIncome = sumBy(accountStats, (a) => a.incomeSum)
  const totalExpense = sumBy(accountStats, (a) => a.expenseSum)
  const totalInvestmentValue = sumBy(userAssets, (a) =>
    Math.max(assetValue(a, costBasis.get(a.id) ?? 0), 0)
  )
  const owed = sumBy(debtors, (d) => d.amountToPay)
  const netWorth = totalBalance + totalInvestmentValue + owed

  const categoryList = (type: AppTransactionType, total: number) =>
    categoryShares(
      categorySums
        .filter((r) => r.type === type)
        .map((r) => ({ ...r, total: toNum(r.total) })),
      total
    )

  return {
    netWorthHistory: netWorthHistory(dayDeltas, snapshots, netWorth),
    totals: {
      balance: totalBalance,
      income: totalIncome,
      expense: totalExpense,
      owed,
      totalInvestmentValue,
      netWorth,
    },
    accounts: accountStats,
    investments: investmentStructure(userAssets, costBasis),
    debtors,
    topExpenseCategories: categoryList(TRANSACTION_TYPES.EXPENSE, totalExpense),
    topIncomeCategories: categoryList(TRANSACTION_TYPES.INCOME, totalIncome),
  }
}
