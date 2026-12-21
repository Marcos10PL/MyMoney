import { inArray, isNotNull } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { transactions } from '~~/server/db/schema'

export const loadPerformanceSources = async (user: UserScope) => {
  const [snapshots, txs] = await Promise.all([
    snapshotRows(user, { valued: false }),
    db
      .select({
        assetId: transactions.assetId,
        date: transactions.date,
        type: transactions.type,
        amount: transactions.amount,
      })
      .from(transactions)
      .where(
        user.own(
          transactions,
          isNotNull(transactions.assetId),
          inArray(transactions.type, TRADE_TYPES)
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
): PortfolioPerformance => {
  const invest = runningTotal()
  const snapshots: PortfolioPerformance['snapshots'] = []

  for (const s of sources.snapshots) {
    const share = proportions.get(s.assetId)
    if (share === undefined) continue
    const total = invest(s.assetId, share * toNum(s.value))

    if (snapshots.at(-1)?.date === s.date)
      snapshots.at(-1)!.value = roundTo(total)
    else snapshots.push({ date: s.date, value: roundTo(total) })
  }

  const flows = sources.transactions
    .map((t) => ({
      date: utcDay(t.date),
      type: t.type,
      amount: roundTo(
        toNum(t.amount) * (proportions.get(t.assetId ?? '') ?? 0)
      ),
    }))
    .filter((t) => t.amount > 0)

  return { snapshots, transactions: flows }
}

export const gainSeries = (
  { snapshots, transactions: flows }: PortfolioPerformance,
  count = 12
) => {
  let i = 0
  let invested = 0
  return snapshots.slice(-count).map((s) => {
    while (i < flows.length && flows[i]!.date <= s.date) {
      const t = flows[i++]!
      invested += isBuy(t) ? t.amount : -t.amount
    }
    return roundTo(s.value - invested)
  })
}
