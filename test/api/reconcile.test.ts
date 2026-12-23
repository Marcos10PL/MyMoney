import { describe, expect, it } from 'vitest'
import { type Api, createUser } from './client'
import {
  balanceOn,
  createAccount,
  createCategory,
  expense,
  reconcile,
  reconcilesOf,
  transfer,
} from './fixtures'

const OPENING = { balance: 1000, date: '2026-01-01' }

const adjustmentsOf = async (api: Api, account: string) =>
  (
    await api.get(
      `/api/transactions?accountIds=${account}&types=adjustment&sortBy=date&sortOrder=asc`
    )
  ).data as { id: string; date: string; amount: string; isOpening: boolean }[]

const setup = async () => {
  const { api } = await createUser()
  const account = await createAccount(api, OPENING)
  const category = await createCategory(api)
  return { api, account, category }
}

describe('reconcile', () => {
  it('books the difference to the real balance', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 900, '2026-03-31')

    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
    expect(await reconcilesOf(api, account)).toEqual([['2026-03-31', -100]])
  })

  it('keeps a matching balance as a confirmed one, at 0', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 1000, '2026-03-31')

    expect(await reconcilesOf(api, account)).toEqual([['2026-03-31', 0]])
  })

  it('replaces the same day instead of adding up', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 900, '2026-03-31')
    await reconcile(api, account, 950, '2026-03-31')

    expect(await reconcilesOf(api, account)).toEqual([['2026-03-31', -50]])
  })

  it('keeps a later reconcile when one is made before it', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 1500, '2026-03-31')
    await reconcile(api, account, 1200, '2026-02-28')

    expect(await balanceOn(api, account, '2026-02-28')).toBe(1200)
    expect(await balanceOn(api, account, '2026-03-31')).toBe(1500)
  })

  it('keeps a later reconcile when an earlier one is deleted', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 1200, '2026-02-28')
    await reconcile(api, account, 1500, '2026-03-31')
    const list = (
      await api.get(`/api/transactions?accountIds=${account}&types=adjustment`)
    ).data
    const february = list.find((t: { date: string }) => t.date === '2026-02-28')

    await api.delete(`/api/transactions/${february.id}`)

    expect(await balanceOn(api, account, '2026-03-31')).toBe(1500)
  })

  it('takes up a forgotten transaction added before it', async () => {
    const { api, account, category } = await setup()
    await reconcile(api, account, 900, '2026-03-31')

    await api.post(
      '/api/transactions',
      expense(account, category, 100, '2026-03-10')
    )
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
    expect(await reconcilesOf(api, account)).toEqual([['2026-03-31', 0]])

    const [tx] = (
      await api.get(`/api/transactions?accountIds=${account}&types=expense`)
    ).data
    await api.put(
      `/api/transactions/${tx.id}`,
      expense(account, category, 150, '2026-03-10')
    )
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)

    // moved past the reconcile: it no longer belongs in it
    await api.put(
      `/api/transactions/${tx.id}`,
      expense(account, category, 150, '2026-04-05')
    )
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
    expect(await balanceOn(api, account, '2026-04-05')).toBe(750)

    await api.delete(`/api/transactions/${tx.id}`)
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
  })

  it('leaves a transaction of its own day to move the balance', async () => {
    const { api, account, category } = await setup()
    const other = await createAccount(api, OPENING)
    await reconcile(api, account, 900, '2026-03-31')
    await api.post(
      '/api/transactions',
      expense(account, category, 30, '2026-03-31')
    )
    await api.post(
      '/api/transactions',
      transfer(account, other, 300, '2026-03-31')
    )

    expect(await balanceOn(api, account, '2026-03-31')).toBe(900 - 30 - 300)
    expect(await balanceOn(api, other, '2026-03-31')).toBe(1300)
    expect(await reconcilesOf(api, account)).toEqual([['2026-03-31', -100]])
  })

  it('changes only the first reconcile after a change', async () => {
    const { api, account, category } = await setup()
    await reconcile(api, account, 900, '2026-03-31')
    await reconcile(api, account, 800, '2026-04-30')
    await api.post(
      '/api/transactions',
      expense(account, category, 50, '2026-04-10')
    )

    expect(await reconcilesOf(api, account)).toEqual([
      ['2026-03-31', -100],
      ['2026-04-30', -50],
    ])
    expect(await balanceOn(api, account, '2026-04-30')).toBe(800)
  })

  it('holds on both accounts of a transfer', async () => {
    const { api, account } = await setup()
    const other = await createAccount(api, OPENING)
    await reconcile(api, account, 900, '2026-03-31')
    await reconcile(api, other, 500, '2026-03-31')

    await api.post(
      '/api/transactions',
      transfer(account, other, 200, '2026-03-15')
    )
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
    expect(await balanceOn(api, other, '2026-03-31')).toBe(500)

    const [tx] = (
      await api.get(`/api/transactions?accountIds=${account}&types=transfer`)
    ).data
    await api.delete(`/api/transactions/${tx.id}`)
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
    expect(await balanceOn(api, other, '2026-03-31')).toBe(500)
  })

  it('holds when the opening balance changes', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 900, '2026-03-31')
    const [opening] = await adjustmentsOf(api, account)
    await api.post(`/api/accounts/${account}/reconcile`, {
      balance: 1100,
      date: OPENING.date,
      replaceId: opening!.id,
    })

    expect(await balanceOn(api, account, OPENING.date)).toBe(1100)
    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
    expect((await adjustmentsOf(api, account))[0]!.isOpening).toBe(true)
  })

  it('keeps a reconcile when the opening moves onto its day', async () => {
    const { api, account } = await setup()
    await reconcile(api, account, 900, '2026-03-31')
    const [opening] = await adjustmentsOf(api, account)
    await api.post(`/api/accounts/${account}/reconcile`, {
      balance: 1000,
      date: '2026-03-31',
      replaceId: opening!.id,
    })

    expect(await reconcilesOf(api, account)).toHaveLength(1)
  })

  it("opens a new account with its first one, on the account's first day", async () => {
    const { api } = await createUser()
    const account = await createAccount(api)
    const category = await createCategory(api)
    await api.post(
      '/api/transactions',
      expense(account, category, 50, '2026-02-10')
    )
    await reconcile(api, account, 950, '2026-03-31')
    await reconcile(api, account, 900, '2026-04-30')

    const [opening, ...rest] = await adjustmentsOf(api, account)
    expect(opening).toMatchObject({ isOpening: true, date: '2026-02-10' })
    expect(Number(opening!.amount)).toBe(1000)
    expect(rest.map((t) => t.isOpening)).toEqual([false])
    expect(await balanceOn(api, account, '2026-03-31')).toBe(950)
    expect(await balanceOn(api, account, '2026-04-30')).toBe(900)
  })

  it('holds when a category goes with its transactions', async () => {
    const { api, account, category } = await setup()
    await api.post(
      '/api/transactions',
      expense(account, category, 100, '2026-03-10')
    )
    await reconcile(api, account, 900, '2026-03-31')

    await api.delete(`/api/categories/${category}?withTransactions=true`)

    expect(await balanceOn(api, account, '2026-03-31')).toBe(900)
  })

  it('answers reconciles of one day sent at once without a server error', async () => {
    const { api, account } = await setup()
    const results = await Promise.all(
      [1, 2, 3, 4, 5, 6].map((i) =>
        reconcile(api, account, 1000 + i, '2026-03-31')
      )
    )

    expect(results.every((r) => r.status === 200 || r.status === 409)).toBe(
      true
    )
    expect(await reconcilesOf(api, account)).toHaveLength(1)
  })
})
