export const APP_TIMEZONE = 'Europe/Warsaw'

const dayFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
})

/** 'YYYY-MM-DD' of the given moment in APP_TIMEZONE */
export const toIsoDay = (date: Date = new Date()) => dayFormatter.format(date)

export const todayIso = () => toIsoDay()

export const isNotFutureDay = (iso: string) => iso.slice(0, 10) <= todayIso()
