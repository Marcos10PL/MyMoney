export const formatNumber = (
  value?: number | null,
  options?: { fractionDigits?: number }
) => {
  if (!value) return '--'

  const { fractionDigits } = options || {}

  return new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: fractionDigits ?? 0,
    maximumFractionDigits: fractionDigits ?? 2,
  }).format(value)
}

export const formatCurrency = (
  amount?: number | null,
  options?: {
    currency?: string
    fractionDigits?: number
    includeZero?: boolean
    signed?: boolean
  }
) => {
  const {
    currency = 'PLN',
    fractionDigits,
    includeZero,
    signed,
  } = options || {}

  if (amount == null) return '--'

  const normalized = roundTo(amount, Math.max(2, fractionDigits ?? 2))
  if (!normalized && !includeZero) return '--'

  const shown = isZeroAt(normalized, fractionDigits ?? 2) ? 0 : normalized

  const text = new Intl.NumberFormat('pl-PL', {
    style: 'currency',
    currency,
    ...(fractionDigits != null && {
      minimumFractionDigits: Math.min(2, fractionDigits),
      maximumFractionDigits: fractionDigits,
    }),
  }).format(shown)

  return signed && shown > 0 ? `+${text}` : text
}

export const formatCompact = (
  value?: number | null,
  { signed = false }: { signed?: boolean } = {}
) => {
  if (value == null) return '--'
  const abs = Math.abs(value)
  const fmt = (v: number, suffix = '') =>
    `${signed ? plusSign(value, 0) : ''}${v.toLocaleString('pl-PL', { maximumFractionDigits: suffix ? 1 : 0 })}${suffix && ` ${suffix}`}`
  if (abs >= 999_950) return fmt(value / 1_000_000, 'mln')
  if (abs >= 999.5) return fmt(value / 1_000, 'tys.')
  return fmt(roundTo(value, 0))
}

export const plural = (
  n: number,
  [one, few, many]: [string, string, string]
) => {
  if (n === 1) return one
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few
  return many
}

export const formatPercent = (value: number, fractionDigits = 1) =>
  value.toLocaleString('pl-PL', {
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  })

export const formatQuantity = (value?: number | string | null) => {
  if (value == null) return '--'

  const num = typeof value === 'string' ? parseFloat(value) : value
  if (isNaN(num)) return '--'

  return new Intl.NumberFormat('pl-PL', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 6,
  }).format(num)
}

export const formatDate = (
  date?: string | Date | null,
  options?: { withTime?: boolean }
) => {
  const { withTime } = options || {}

  if (!date) return '--'

  return new Date(date).toLocaleString('pl-PL', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(withTime && { hour: '2-digit', minute: '2-digit' }),
  })
}

export const plusSign = (
  value: number | null | undefined,
  fractionDigits = 2
) => (!isZeroAt(value, fractionDigits) && value! > 0 ? '+' : '')

export const formatSignedPercent = (
  value: number | null | undefined,
  fractionDigits?: number,
  unit = '%'
) => {
  const digits = fractionDigits ?? 2
  if (isZeroAt(value, digits)) return `0${unit}`
  const text =
    fractionDigits == null
      ? formatNumber(value)
      : formatPercent(value!, fractionDigits)
  return `${plusSign(value, digits)}${text}${unit}`
}

export const trendClass = (
  value: number | null | undefined,
  fractionDigits = 2,
  [gain, loss] = ['text-mm-gain', 'text-mm-loss']
) =>
  isZeroAt(value, fractionDigits)
    ? 'text-highlighted'
    : value! > 0
      ? gain
      : loss
