import { and, asc, eq, isNull, not, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { categories, transactions } from '~~/server/db/schema'

// dates are stored as UTC midnight of the day, so the UTC month is the month
const txMonth = sql<string>`to_char(${transactions.date} at time zone 'UTC', 'YYYY-MM')`

// a few thousand rows at most: the page slices any range itself
export const getMonthlyAnalysis = async (
  user: UserScope
): Promise<MonthlyAnalysis> => {
  const byUser = user.own(transactions)

  const [monthRows, categoryRows, cashRows, snapshots] = await Promise.all([
    db
      .select({
        month: txMonth,
        income: sumIf(TRANSACTION_TYPES.INCOME),
        expense: sumIf(TRANSACTION_TYPES.EXPENSE),
      })
      .from(transactions)
      .where(byUser)
      .groupBy(txMonth)
      .orderBy(asc(txMonth)),
    db
      .select({
        month: txMonth,
        id: categories.id,
        name: categories.name,
        type: transactions.type,
        total: sql<string>`sum(${transactions.amount})`,
      })
      .from(transactions)
      .innerJoin(categories, eq(transactions.categoryId, categories.id))
      .where(and(byUser, isIncomeOrExpense))
      .groupBy(txMonth, categories.id, categories.name, transactions.type),
    db
      .select({ month: txMonth, delta: sql<string>`sum(${balanceDeltaSql})` })
      .from(transactions)
      .where(
        and(
          byUser,
          isNotLoan,
          // uncategorized income/expense is the starting state, not growth
          not(and(isIncomeOrExpense, isNull(transactions.categoryId))!)
        )
      )
      .groupBy(txMonth),
    snapshotRows(user),
  ])

  const cashByMonth = new Map(cashRows.map((r) => [r.month, toNum(r.delta)]))
  const snapsByMonth = groupBy(snapshots, (snap) => monthKey(snap.date))
  const invest = runningTotal()
  let invested = 0
  const wealth = [...new Set([...cashByMonth.keys(), ...snapsByMonth.keys()])]
    .sort()
    .map((month) => {
      const before = invested
      for (const snap of snapsByMonth.get(month) ?? [])
        invested = invest(snap.assetId, toNum(snap.value))
      return {
        month,
        change: (cashByMonth.get(month) ?? 0) + invested - before,
      }
    })

  return {
    months: monthRows.map((r) => ({
      month: r.month,
      income: toNum(r.income),
      expense: toNum(r.expense),
    })),
    categories: categoryRows.map((r) => ({
      month: r.month,
      id: r.id,
      name: r.name,
      type: r.type as AppCategoryType,
      total: toNum(r.total),
    })),
    wealth,
  }
}
