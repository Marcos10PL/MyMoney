import {
  asc,
  eq,
  inArray,
  isNotNull,
  isNull,
  max,
  notInArray,
  sql,
} from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  assetSnapshots,
  assets,
  portfolioSections,
  transactions,
} from '~~/server/db/schema'

export const TRADE_TYPES = [
  TRANSACTION_TYPES.INVESTMENT_BUY,
  TRANSACTION_TYPES.INVESTMENT_SELL,
]

export const isIncomeOrExpense = inArray(transactions.type, [
  TRANSACTION_TYPES.INCOME,
  TRANSACTION_TYPES.EXPENSE,
])

export const isNotLoan = notInArray(transactions.type, [
  TRANSACTION_TYPES.LOAN_GIVEN,
  TRANSACTION_TYPES.LOAN_RETURNED,
])

export const unvaluedTradeSql = (user: UserScope) =>
  sql`case when ${inArray(
    transactions.assetId,
    db
      .select({ id: assets.id })
      .from(assets)
      .where(user.own(assets, isNull(assets.value)))
  )} then case when ${transactions.type} = ${TRANSACTION_TYPES.INVESTMENT_BUY} then ${transactions.amount} else -${transactions.amount} end else 0 end`

export const snapshotRows = (user: UserScope, { valued = true } = {}) =>
  db
    .select({
      assetId: assetSnapshots.assetId,
      date: assetSnapshots.date,
      value: assetSnapshots.value,
    })
    .from(assetSnapshots)
    .innerJoin(assets, eq(assetSnapshots.assetId, assets.id))
    .where(
      valued ? user.own(assets, isNotNull(assets.value)) : user.own(assets)
    )
    .orderBy(asc(assetSnapshots.date))

export const runningTotal = () => {
  const latest = new Map<string, number>()
  let total = 0
  return (assetId: string, value: number) => {
    total += value - (latest.get(assetId) ?? 0)
    latest.set(assetId, value)
    return total
  }
}

export const nextSectionPosition = async (
  portfolioId: string,
  executor: Executor = db
) => {
  const [last] = await executor
    .select({ position: max(portfolioSections.position) })
    .from(portfolioSections)
    .where(eq(portfolioSections.portfolioId, portfolioId))
  return (last?.position ?? -1) + 1
}
