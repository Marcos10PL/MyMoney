import { describe, expect, it } from 'vitest'
import { createUser, type Api } from './client'
import {
  balanceNow,
  balanceOn,
  createAccount,
  createAsset,
  createCategory,
  expense,
  income,
  transfer,
} from './fixtures'

describe('balances', () => {
  it('sums the opening balance and every kind of transaction', async () => {
    const { api } = await createUser()
    const main = await createAccount(api, { balance: 1000, date: '2026-01-01' })
    const savings = await createAccount(api)
    const salary = await createCategory(api, 'income')
    const spending = await createCategory(api)

    await api.post('/api/transactions', income(main, salary, 500, '2026-02-01'))
    await api.post(
      '/api/transactions',
      expense(main, spending, 120.5, '2026-02-02')
    )
    await api.post(
      '/api/transactions',
      transfer(main, savings, 300, '2026-02-03')
    )
    await api.post('/api/transactions', {
      name: 'Pożyczka',
      type: 'loan_given',
      amount: 50,
      date: '2026-02-04',
      accountId: main,
      counterparty: 'Jan',
    })

    expect(await balanceNow(api, main)).toBe(1000 + 500 - 120.5 - 300 - 50)
    expect(await balanceNow(api, savings)).toBe(300)
    expect(await balanceOn(api, main, '2026-02-01')).toBe(1500)
  })

  it('counts a transaction on its whole day', async () => {
    const { api } = await createUser()
    const account = await createAccount(api, {
      balance: 100,
      date: '2026-01-01',
    })
    const category = await createCategory(api)
    await api.post(
      '/api/transactions',
      expense(account, category, 30, '2026-03-10')
    )

    expect(await balanceOn(api, account, '2026-03-09')).toBe(100)
    expect(await balanceOn(api, account, '2026-03-10')).toBe(70)
  })

  it('refuses a date with a time of day', async () => {
    const { api } = await createUser()
    const account = await createAccount(api)
    const category = await createCategory(api)
    const res = await api.post(
      '/api/transactions',
      expense(account, category, 30, '2026-03-10T14:30:00Z')
    )
    expect(res.status).toBe(400)
  })
})

describe('investments', () => {
  const netWorth = async (api: Api) =>
    (await api.get('/api/stats')).data.totals.netWorth as number

  it('values an asset without a valuation at its cost', async () => {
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

    expect(await balanceNow(api, account)).toBe(6000)
    expect(await netWorth(api)).toBe(10_000)
  })

  it('moves no balance for a trade from outside the app', async () => {
    const { api } = await createUser()
    const account = await createAccount(api, {
      balance: 1000,
      date: '2026-01-01',
    })
    const asset = await createAsset(api, 'treasury_bonds')

    const res = await api.post('/api/transactions', {
      name: 'Zakup',
      type: 'investment_buy',
      amount: 500,
      date: '2026-02-01',
      assetId: asset,
    })

    expect(res.status).toBe(200)
    expect(await balanceNow(api, account)).toBe(1000)
    expect(await netWorth(api)).toBe(1500)
    // a trade from outside is the starting state, not growth
    const { wealth } = (await api.get('/api/analysis')).data
    expect(
      wealth.find((w: { month: string }) => w.month === '2026-02')?.change ?? 0
    ).toBe(0)
  })
})
