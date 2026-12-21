import { describe, expect, it } from 'vitest'
import {
  isNotBeforeMinDay,
  monthCount,
  monthKey,
  toIsoDay,
} from '#shared/utils/dates'

describe('toIsoDay', () => {
  it('gives the day in Poland, not in UTC', () => {
    // 23:30 UTC on 31 Dec is already 1 Jan in Warsaw
    expect(toIsoDay(new Date('2025-12-31T23:30:00Z'))).toBe('2026-01-01')
    expect(toIsoDay(new Date('2026-07-01T21:59:00Z'))).toBe('2026-07-01')
  })
})

describe('months', () => {
  it('counts both ends', () => {
    expect(monthCount('2026-01-15', '2026-01-20')).toBe(1)
    expect(monthCount('2025-11-01', '2026-02-28')).toBe(4)
  })

  it('keys a day by its month', () => {
    expect(monthKey('2026-03-31')).toBe('2026-03')
  })
})

describe('isNotBeforeMinDay', () => {
  it('catches a mistyped year', () => {
    expect(isNotBeforeMinDay('0202-01-01')).toBe(false)
    expect(isNotBeforeMinDay('2026-01-01')).toBe(true)
  })
})
