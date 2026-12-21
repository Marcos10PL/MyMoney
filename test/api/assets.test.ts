import { beforeEach, describe, expect, it } from 'vitest'
import { createUser, type Api } from './client'
import { balanceNow, createAccount, createAsset } from './fixtures'

let api: Api
let account: string
let asset: string

beforeEach(async () => {
  api = (await createUser()).api
  account = await createAccount(api, { balance: 10_000, date: '2026-01-01' })
  asset = await createAsset(api)
})

const trade = (type: string, amount: number, date: string, extra = {}) =>
  api.post('/api/transactions', {
    name: type,
    type,
    amount,
    date,
    accountId: account,
    assetId: asset,
    ...extra,
  })

const assetNow = async () =>
  (await api.get('/api/investments/assets')).data.find(
    (a: { id: string }) => a.id === asset
  ) as {
    currentValue: number
    costBasis: number
    profit: number
    profitPercent: number
  }

const valuation = (value: number, date: string) =>
  api.post(`/api/investments/assets/${asset}/snapshots`, { value, date })

const snapshots = async () =>
  (await api.get(`/api/investments/assets/${asset}/snapshots`)).data as {
    id: string
    date: string
    value: number
  }[]

describe('valuations', () => {
  it('make the latest one the value, then fall back when it goes', async () => {
    await trade('investment_buy', 4000, '2026-02-01')
    expect((await assetNow()).currentValue).toBe(4000)

    await valuation(4500, '2026-03-01')
    await valuation(5000, '2026-04-01')
    expect(await assetNow()).toMatchObject({
      currentValue: 5000,
      costBasis: 4000,
      profit: 1000,
      profitPercent: 25,
    })

    const [march, april] = await snapshots()
    await api.delete(`/api/investments/assets/${asset}/snapshots/${april!.id}`)
    expect((await assetNow()).currentValue).toBe(4500)
    await api.delete(`/api/investments/assets/${asset}/snapshots/${march!.id}`)
    // no valuation left: worth what was paid
    expect((await assetNow()).currentValue).toBe(4000)
  })

  it('refuse moving a valuation onto a taken day', async () => {
    await valuation(1, '2026-03-01')
    await valuation(2, '2026-04-01')
    const [, april] = await snapshots()
    const res = await api.put(
      `/api/investments/assets/${asset}/snapshots/${april!.id}`,
      {
        value: 2,
        date: '2026-03-01',
      }
    )
    expect([res.status, res.code]).toEqual([409, 'SNAPSHOT_DATE_TAKEN'])
  })
})

describe('trades', () => {
  it('save the valuation given with a buy on its day', async () => {
    await trade('investment_buy', 4000, '2026-02-01', { marketValue: 4000 })
    await trade('investment_buy', 1000, '2026-03-01', { marketValue: 5200 })

    expect((await snapshots()).map((s) => [s.date, s.value])).toEqual([
      ['2026-02-01', 4000],
      ['2026-03-01', 5200],
    ])
    expect((await assetNow()).currentValue).toBe(5200)
  })

  it('keep a newer valuation when a buy is backdated', async () => {
    await valuation(9000, '2026-05-01')
    await trade('investment_buy', 1000, '2026-02-01', { marketValue: 1000 })

    expect((await assetNow()).currentValue).toBe(9000)
  })

  it('move money between the account and the asset on a sell', async () => {
    await trade('investment_buy', 4000, '2026-02-01')
    await trade('investment_sell', 1500, '2026-03-01')

    expect(await balanceNow(api, account)).toBe(10_000 - 4000 + 1500)
    expect((await assetNow()).costBasis).toBe(2500)
  })
})

describe('deleting an asset', () => {
  it('keeps trades paid from an account unless told otherwise', async () => {
    await trade('investment_buy', 4000, '2026-02-01')
    await api.delete(`/api/investments/assets/${asset}`)
    expect(await balanceNow(api, account)).toBe(6000)
  })

  it('takes its trades along when asked, balances back', async () => {
    await trade('investment_buy', 4000, '2026-02-01')
    await api.delete(`/api/investments/assets/${asset}?withTrades=true`)
    expect(await balanceNow(api, account)).toBe(10_000)
  })

  it('always takes trades from outside the app along', async () => {
    await trade('investment_buy', 500, '2026-02-01', { accountId: null })
    await api.delete(`/api/investments/assets/${asset}`)
    const left = (await api.get('/api/transactions?types=investment_buy')).data
    expect(left).toEqual([])
  })
})
