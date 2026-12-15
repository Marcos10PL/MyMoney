import { and, eq, inArray, isNotNull } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { assetSnapshots, transactions } from '~~/server/db/schema'

type AllocationRow = Pick<
  AppPortfolioAsset,
  'assetId' | 'allocatedAmount' | 'allocationMode'
>

export const portfolioProportions = (
  rows: AllocationRow[],
  ctx: {
    currentValueByAsset: Map<string, number>
    costBasisByAsset: Map<string, number>
    explicitByValue: Map<string, number>
    explicitByCost: Map<string, number>
  }
) => {
  const proportions = new Map<string, number>()
  for (const pa of rows) {
    const currentValue = ctx.currentValueByAsset.get(pa.assetId) ?? 0
    const costBasis = ctx.costBasisByAsset.get(pa.assetId) ?? 0
    const effective =
      pa.allocatedAmount !== null
        ? toValueEquivalent(
            parseFloat(pa.allocatedAmount) || 0,
            pa.allocationMode,
            costBasis,
            currentValue
          )
        : resolveRemainingValue(
            pa.allocationMode,
            costBasis,
            currentValue,
            ctx.explicitByValue.get(pa.assetId) ?? 0,
            ctx.explicitByCost.get(pa.assetId) ?? 0
          )
    proportions.set(pa.assetId, currentValue > 0 ? effective / currentValue : 1)
  }
  return proportions
}

export const loadPerformanceSources = async (
  assetIds: string[],
  userId: string
) => {
  if (!assetIds.length) return { snapshots: [], transactions: [] }
  const [snapshots, txs] = await Promise.all([
    db
      .select({
        assetId: assetSnapshots.assetId,
        date: assetSnapshots.date,
        value: assetSnapshots.value,
      })
      .from(assetSnapshots)
      .where(inArray(assetSnapshots.assetId, assetIds))
      .orderBy(assetSnapshots.date),
    db
      .select({
        assetId: transactions.assetId,
        date: transactions.date,
        type: transactions.type,
        amount: transactions.amount,
      })
      .from(transactions)
      .where(
        and(
          eq(transactions.userId, userId),
          isNotNull(transactions.assetId),
          inArray(transactions.assetId, assetIds),
          inArray(transactions.type, [
            TRANSACTION_TYPES.INVESTMENT_BUY,
            TRANSACTION_TYPES.INVESTMENT_SELL,
          ])
        )
      )
      .orderBy(transactions.date),
  ])
  return { snapshots, transactions: txs }
}

type Sources = Awaited<ReturnType<typeof loadPerformanceSources>>

export const buildPortfolioPerformance = (
  sources: Sources,
  proportions: Map<string, number>
): AssetPerformanceData => {
  const latestByAsset = new Map<string, number>()
  const snapshots: AssetPerformanceData['snapshots'] = []
  let total = 0

  for (const s of sources.snapshots) {
    const share = proportions.get(s.assetId)
    if (share === undefined) continue
    const value = parseFloat(s.value)
    total += share * (value - (latestByAsset.get(s.assetId) ?? 0))
    latestByAsset.set(s.assetId, value)

    if (snapshots.at(-1)?.date === s.date)
      snapshots.at(-1)!.value = roundTo(total)
    else snapshots.push({ date: s.date, value: roundTo(total) })
  }

  const flows = sources.transactions
    .map((t) => ({
      date:
        typeof t.date === 'string' ? t.date : t.date.toISOString().slice(0, 10),
      type: t.type,
      amount: roundTo(
        parseFloat(t.amount) * (proportions.get(t.assetId ?? '') ?? 0)
      ),
    }))
    .filter((t) => t.amount > 0)

  return { snapshots, transactions: flows }
}

export const gainSeries = (
  { snapshots, transactions: flows }: AssetPerformanceData,
  count = 12
) => {
  let i = 0
  let invested = 0
  return snapshots.slice(-count).map((s) => {
    while (i < flows.length && flows[i]!.date <= s.date) {
      const t = flows[i++]!
      invested +=
        t.type === TRANSACTION_TYPES.INVESTMENT_SELL ? -t.amount : t.amount
    }
    return roundTo(s.value - invested)
  })
}
