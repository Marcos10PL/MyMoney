import { asc, eq, inArray, isNotNull, max, notInArray } from 'drizzle-orm'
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

// the sum of each asset's latest valuation, fed valuation by valuation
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
