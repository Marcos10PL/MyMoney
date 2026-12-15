import { and, asc, eq, gt, inArray, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  accounts,
  assetSnapshots,
  assets,
  banks,
  categories,
  transactions,
} from '~~/server/db/schema'

const num = (v: string | null) => parseFloat(v ?? '') || 0

const txDay = sql<string>`to_char(${transactions.date} at time zone 'UTC', 'YYYY-MM-DD')`
const sumIf = (type: AppTransactionType) =>
  sql<string>`sum(case when ${transactions.type} = ${type} and ${transactions.categoryId} is not null then ${transactions.amount} else 0 end)`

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

export const getDashboardStats = async (
  userId: string
): Promise<DashboardStats> => {
  const byUser = eq(transactions.userId, userId)

  const [
    userAccounts,
    accountSums,
    categorySums,
    dayDeltas,
    loanRows,
    [investmentRow],
    snapshots,
  ] = await Promise.all([
    db
      .select({ account: accounts, bankName: banks.name })
      .from(accounts)
      .leftJoin(banks, eq(accounts.bankId, banks.id))
      .where(eq(accounts.userId, userId)),
    // uncategorized income/expense is left out of the sums on purpose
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
      .where(
        and(
          byUser,
          inArray(transactions.type, [
            TRANSACTION_TYPES.INCOME,
            TRANSACTION_TYPES.EXPENSE,
          ])
        )
      )
      .groupBy(categories.id, categories.name, transactions.type),
    db
      .select({ day: txDay, delta: sql<string>`sum(${balanceDeltaSql})` })
      .from(transactions)
      .where(byUser)
      .groupBy(txDay),
    db
      .select({
        id: transactions.id,
        type: transactions.type,
        counterparty: transactions.counterparty,
        amount: transactions.amount,
        loanId: transactions.transactionId,
      })
      .from(transactions)
      .where(
        and(
          byUser,
          inArray(transactions.type, [
            TRANSACTION_TYPES.LOAN_GIVEN,
            TRANSACTION_TYPES.LOAN_RETURNED,
          ])
        )
      ),
    // assets valued via linked accounts are already in the account balances
    db
      .select({ total: sql<string>`sum(${assets.value})` })
      .from(assets)
      .where(and(eq(assets.userId, userId), gt(assets.value, '0'))),
    db
      .select({
        assetId: assetSnapshots.assetId,
        date: assetSnapshots.date,
        value: assetSnapshots.value,
      })
      .from(assetSnapshots)
      .innerJoin(assets, eq(assetSnapshots.assetId, assets.id))
      .where(and(eq(assets.userId, userId), gt(assets.value, '0')))
      .orderBy(asc(assetSnapshots.date)),
  ])

  const sumsByAccount = new Map(accountSums.map((r) => [r.accountId, r]))
  const accountStats: AccountStats[] = userAccounts.map(
    ({ account: acc, bankName }) => {
      const sums = sumsByAccount.get(acc.id)
      return {
        id: acc.id,
        name: acc.name,
        type: acc.type,
        bank: bankName,
        isActive: acc.isActive,
        percentage: acc.percentage != null ? parseFloat(acc.percentage) : null,
        durationEndDate:
          acc.duration === 'fixed' && acc.durationEndDate
            ? acc.durationEndDate.toISOString()
            : null,
        balance: num(sums?.balance ?? null),
        incomeSum: num(sums?.income ?? null),
        expenseSum: num(sums?.expense ?? null),
      }
    }
  )

  const sumOf = <T>(list: T[], pick: (item: T) => number) =>
    list.reduce((sum, item) => sum + pick(item), 0)
  const totalBalance = sumOf(accountStats, (a) => a.balance)
  const totalIncome = sumOf(accountStats, (a) => a.incomeSum)
  const totalExpense = sumOf(accountStats, (a) => a.expenseSum)
  const totalInvestmentValue = num(investmentRow?.total ?? null)

  const categoryList = (type: AppTransactionType, total: number) =>
    categorySums
      .filter((r) => r.type === type)
      .map((r) => ({
        categoryId: r.categoryId,
        name: r.name,
        total: num(r.total),
        percent: total > 0 ? (num(r.total) / total) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total)

  // remaining amount per given loan, grouped by who owes it
  const remaining = new Map<string, { counterparty: string; left: number }>()
  for (const r of loanRows)
    if (r.type === TRANSACTION_TYPES.LOAN_GIVEN)
      remaining.set(r.id, {
        counterparty: r.counterparty!,
        left: num(r.amount),
      })
  for (const r of loanRows) {
    if (r.type !== TRANSACTION_TYPES.LOAN_RETURNED || !r.loanId) continue
    const loan = remaining.get(r.loanId)
    if (loan) loan.left -= num(r.amount)
    else console.warn(`[stats] loan return ${r.id}: unknown loan ${r.loanId}`)
  }
  const debtorsMap = new Map<string, Debtor>()
  for (const { counterparty, left } of remaining.values()) {
    if (roundTo(left) <= 0) continue
    const debtor = debtorsMap.get(counterparty) ?? {
      counterparty,
      amountToPay: 0,
      loansCount: 0,
    }
    debtor.amountToPay += left
    debtor.loansCount++
    debtorsMap.set(counterparty, debtor)
  }
  const debtors = [...debtorsMap.values()]

  const deltaByDay = new Map(dayDeltas.map((r) => [r.day, num(r.delta)]))
  const snapsByDay = new Map<string, { assetId: string; value: number }[]>()
  for (const snap of snapshots) {
    const list = snapsByDay.get(snap.date) ?? []
    list.push({ assetId: snap.assetId, value: num(snap.value) })
    snapsByDay.set(snap.date, list)
  }

  const days = [...new Set([...deltaByDay.keys(), ...snapsByDay.keys()])].sort()
  const latestByAsset = new Map<string, number>()
  let balance = 0
  let investments = 0
  const history = days.map((day) => {
    balance += deltaByDay.get(day) ?? 0
    for (const s of snapsByDay.get(day) ?? []) {
      investments += s.value - (latestByAsset.get(s.assetId) ?? 0)
      latestByAsset.set(s.assetId, s.value)
    }
    return { date: day, value: roundTo(balance + investments) }
  })

  const today = todayIso()
  const netWorthNow = roundTo(totalBalance + totalInvestmentValue)
  const past = history.filter((p) => p.date < today)
  if (history.length) past.push({ date: today, value: netWorthNow })

  return {
    netWorthHistory: thinOutHistory(past),
    totals: {
      balance: totalBalance,
      income: totalIncome,
      expense: totalExpense,
      owed: sumOf(debtors, (d) => d.amountToPay),
      totalInvestmentValue,
      netWorth: totalBalance + totalInvestmentValue,
    },
    accounts: accountStats,
    debtors,
    topExpenseCategories: categoryList(TRANSACTION_TYPES.EXPENSE, totalExpense),
    topIncomeCategories: categoryList(TRANSACTION_TYPES.INCOME, totalIncome),
  }
}
