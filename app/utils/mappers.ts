import { type CalendarDate, parseDate } from '@internationalized/date'

export const isoToCalendarDate = (iso: string | null | undefined) =>
  iso ? parseDate(iso.slice(0, 10)) : undefined

export const calendarDateToISO = (date: CalendarDate | undefined) => {
  if (!date) return ''

  const utcTimestamp = Date.UTC(date.year, date.month - 1, date.day)
  return new Date(utcTimestamp).toISOString()
}
