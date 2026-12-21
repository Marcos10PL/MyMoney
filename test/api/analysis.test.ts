import { describe, expect, it } from 'vitest'
import { createUser } from './client'
import {
  createAccount,
  createAsset,
  createCategory,
  expense,
  income,
  reconcile,
  transfer,
} from './fixtures'

describe('monthly analysis', () => {
  it('counts savings, reconciles and growth, not the starting state', async () => {
    const { api } = await createUser()
    const main = await createAccount(api, { balance: 5000, date: '2026-01-01' })
    const savings = await createAccount(api)
    const food = await createCategory(api)
    const salary = await createCategory(api, 'income')

    await api.post(
      '/api/transactions',
      income(main, salary, 1000, '2026-02-01')
    )
    await api.post('/api/transactions', expense(main, food, 300, '2026-02-10'))
    await api.post(
      '/api/transactions',
      transfer(main, savings, 500, '2026-02-15')
    )
    await reconcile(api, main, 5000 + 1000 - 300 - 500 - 50, '2026-03-31')

    const { months, wealth } = (await api.get('/api/analysis')).data
    const month = (key: string) =>
      wealth.find((w: { month: string }) => w.month === key) ?? {
        change: 0,
        adjustments: 0,
      }

    expect(
      months.find((m: { month: string }) => m.month === '2026-02')
    ).toEqual({
      month: '2026-02',
      income: 1000,
      expense: 300,
    })
    // the opening balance is the starting state, a transfer moves nothing
    expect(month('2026-01').change).toBe(0)
    expect(month('2026-02')).toMatchObject({ change: 700, adjustments: 0 })
    expect(month('2026-03')).toMatchObject({ change: -50, adjustments: -50 })
  })

  it('keeps a buy at its cost until the first valuation', async () => {
    const { api } = await createUser()
    const account = await createAccount(api, {
      balance: 10_000,
      date: '2026-01-01',
    })
    const asset = await createAsset(api)
    await api.post('/api/transactions', {
      name: 'Zakup',
      type: 'investment_buy',
      amount: 4000,
      date: '2026-02-01',
      accountId: account,
      assetId: asset,
    })
    await api.post(`/api/investments/assets/${asset}/snapshots`, {
      value: 4500,
      date: '2026-04-01',
    })

    const { wealth } = (await api.get('/api/analysis')).data
    const change = (key: string) =>
      wealth.find((w: { month: string }) => w.month === key)?.change ?? 0
    expect(change('2026-02')).toBe(0)
    expect(change('2026-04')).toBe(500)
  })
})
