export const APP_TIMEZONE = 'Europe/Warsaw'
export const HOUR_MS = 3_600_000
export const DAY_MS = 24 * HOUR_MS

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

export const toIsoDay = (date: Date = new Date()) => dayFormatter.format(date)

export const todayIso = () => toIsoDay()

// days are stored at a time of that day in UTC, so its UTC date
export const daysUntil = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / DAY_MS)

export const monthCount = (from: string, to: string) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
  Number(to.slice(5, 7)) -
  Number(from.slice(5, 7)) +
  1

export const monthKey = (day: string | { toString: () => string }) =>
  day.toString().slice(0, 7)

// earliest date the app accepts; catches typos like 0202 instead of 2026
export const MIN_DATE = '2000-01-01'

export const isNotFutureDay = (day: string) => day <= todayIso()

export const isNotBeforeMinDay = (day: string) => day >= MIN_DATE

export const samePeriod = (a: Period, b: Period) =>
  a.from === b.from && a.to === b.to
