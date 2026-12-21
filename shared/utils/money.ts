export const roundTo = (value: number, digits = 2) => {
  const factor = 10 ** digits
  const scaled = Number((Math.abs(value) * factor).toPrecision(15))
  return (Math.sign(value) * Math.round(scaled)) / factor || 0
}

export const hasMaxDecimals = (value: number, digits = 2) =>
  roundTo(value, digits) === value

export const isZeroAt = (value: number | null | undefined, digits = 2) =>
  value == null || roundTo(value, digits) === 0

// a gain as a percent of what it was made on; no base, no percent
export const percentOf = (gain: number, base: number) =>
  base > 0 ? (gain / base) * 100 : null

export const sumBy = <T>(list: readonly T[], pick: (item: T) => number) =>
  list.reduce((sum, item) => sum + pick(item), 0)

export const categoryShares = (
  list: Omit<CategoryStat, 'percent'>[],
  sum: number
): CategoryStat[] =>
  list
    .map(({ categoryId, name, total }) => ({
      categoryId,
      name,
      total,
      percent: percentOf(total, sum) ?? 0,
    }))
    .sort((a, b) => b.total - a.total)

export const isBuy = (t: { type: string }) =>
  t.type === TRANSACTION_TYPES.INVESTMENT_BUY

export const netInvested = (
  trades: readonly { type: string; amount: number }[]
) => sumBy(trades, (t) => (isBuy(t) ? t.amount : -t.amount))

// the part of the income kept; no income, no rate
export const savingsRate = (income: number, expense: number) =>
  percentOf(income - expense, income)
