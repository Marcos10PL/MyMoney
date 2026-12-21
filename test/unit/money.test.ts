import { describe, expect, it } from 'vitest'
import {
  categoryShares,
  hasMaxDecimals,
  isZeroAt,
  netInvested,
  percentOf,
  roundTo,
  savingsRate,
} from '#shared/utils/money'

describe('roundTo', () => {
  it('rounds half away from zero, past float noise', () => {
    expect(roundTo(1.005)).toBe(1.01)
    expect(roundTo(-1.005)).toBe(-1.01)
    expect(roundTo(0.1 + 0.2)).toBe(0.3)
  })

  it('never gives -0', () => {
    expect(Object.is(roundTo(-0.001), 0)).toBe(true)
  })
})

describe('decimals', () => {
  it('accepts at most the given digits', () => {
    expect(hasMaxDecimals(12.34)).toBe(true)
    expect(hasMaxDecimals(12.345)).toBe(false)
  })

  it('treats what rounds to zero as zero', () => {
    expect(isZeroAt(0.004)).toBe(true)
    expect(isZeroAt(0.005)).toBe(false)
    expect(isZeroAt(null)).toBe(true)
  })
})

describe('percentages', () => {
  it('has no percent of nothing', () => {
    expect(percentOf(10, 0)).toBeNull()
    expect(percentOf(10, 200)).toBe(5)
  })

  it('counts the saved part of the income', () => {
    expect(savingsRate(1000, 750)).toBe(25)
    expect(savingsRate(0, 100)).toBeNull()
  })

  it('orders category shares from the largest', () => {
    const shares = categoryShares(
      [
        { categoryId: 'a', name: 'A', total: 25 },
        { categoryId: 'b', name: 'B', total: 75 },
      ],
      100
    )
    expect(shares.map((s) => [s.categoryId, s.percent])).toEqual([
      ['b', 75],
      ['a', 25],
    ])
  })
})

describe('netInvested', () => {
  it('adds buys and takes away sells', () => {
    expect(
      netInvested([
        { type: 'investment_buy', amount: 1000 },
        { type: 'investment_sell', amount: 300 },
      ])
    ).toBe(700)
  })
})
