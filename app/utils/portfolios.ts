export const portfolioGainPercent = (
  p: Pick<Portfolio, 'totalGain' | 'totalCostBasis'>
) => percentOf(p.totalGain, p.totalCostBasis)

export const portfolioCounts = (p: Pick<Portfolio, 'sections'>) => {
  const n = p.sections.length
  const off = p.sections.filter((s) => s.isDrifting).length
  return {
    count: `${n} ${plural(n, ['pozycja', 'pozycje', 'pozycji'])}`,
    drift: off ? `, w tym ${off} poza celem` : null,
  }
}

export const sectionName = (s: Pick<PortfolioSection, 'name' | 'items'>) =>
  s.name ?? s.items[0]?.holding.name ?? 'Bez nazwy'

export const portfolioItemSubtitle = (item: PortfolioItem) => {
  const h = item.holding
  const what =
    h.kind === HOLDING_KINDS.ASSET
      ? ASSET_TYPE_META[h.type].label
      : (h.bankName ?? ACCOUNT_TYPES_LABELS[h.type])
  const part =
    item.allocatedAmount == null
      ? 'w całości'
      : `${item.allocationMode === ALLOCATION_MODES.COST ? 'część kosztu' : 'część'}: ${formatCurrency(item.allocatedAmount, { includeZero: true })}`
  return `${what} · ${part}`
}

// value change less what went in, on the start plus that money
export const periodReturn = (start: number, end: number, net: number) => {
  const gain = end - start - net
  return { gain, percent: percentOf(gain, start + net) }
}

// locked sections keep their amount; the rest closes the gaps to target first
export const splitDeposit = (
  sections: Pick<PortfolioSection, 'id' | 'value' | 'targetPercent'>[],
  totalValue: number,
  deposit: number,
  locked: ReadonlyMap<string, number>
) => {
  const free = sections.filter((s) => !locked.has(s.id))
  const remaining = Math.max(0, deposit - sumBy([...locked.values()], (v) => v))
  const newTotal = totalValue + deposit
  const gaps = free.map((s) =>
    s.targetPercent != null
      ? Math.max(0, (s.targetPercent / 100) * newTotal - s.value)
      : 0
  )
  const totalGap = sumBy(gaps, (g) => g)
  const valueSum = sumBy(free, (s) => s.value)
  const byValue = (s: (typeof free)[number], amount: number) =>
    valueSum > 0 ? (s.value / valueSum) * amount : amount / free.length

  const result = new Map(locked)
  free.forEach((s, i) => {
    const gap = gaps[i]!
    result.set(
      s.id,
      totalGap > remaining
        ? (gap / totalGap) * remaining
        : gap + byValue(s, remaining - totalGap)
    )
  })
  return result
}

export const perfByYear = (
  snapshots: ValuePoint[],
  transactions: Trade[]
): AssetYearlyPerf[] => {
  const byYear = <T extends { date: string }>(list: T[]) =>
    groupBy(list, (item) => parseInt(item.date.slice(0, 4)))
  const snapshotsByYear = byYear(snapshots)
  const txsByYear = byYear(transactions)

  const allYears = new Set([...snapshotsByYear.keys(), ...txsByYear.keys()])
  const result: AssetYearlyPerf[] = []
  let carry: number | null = null

  for (const year of [...allYears].sort()) {
    const ys = snapshotsByYear.get(year) ?? []
    const yearTxs = txsByYear.get(year) ?? []
    const endValue = ys.length > 0 ? ys.at(-1)!.value : null

    const firstDate = carry === null && ys.length > 0 ? ys[0]!.date : null
    // bought on or before the first valuation: the first year starts from 0
    const fromNothing =
      firstDate !== null && yearTxs.some((t) => t.date <= firstDate)
    const startValue =
      carry ?? (fromNothing ? 0 : ys.length > 0 ? ys[0]!.value : null)

    // trades before the first valuation are already inside it
    const cutoffDate = fromNothing ? null : firstDate
    const net = netInvested(
      yearTxs.filter((t) => !cutoffDate || t.date > cutoffDate)
    )
    const perf =
      startValue !== null && endValue !== null
        ? periodReturn(startValue, endValue, net)
        : null

    if (ys.length > 0 || net !== 0) {
      result.push({
        year,
        startValue,
        endValue,
        netInvested: net,
        gain: perf?.gain ?? null,
        returnPercent: perf?.percent ?? null,
      })
    }

    if (endValue !== null) carry = endValue
  }

  return result
}
