import { beforeEach, describe, expect, it } from 'vitest'
import { createUser, type Api } from './client'
import { createAccount, createAsset } from './fixtures'

type Item = { id: string; holding: { id: string }; value: number; gain: number }
type Section = {
  id: string
  name: string | null
  items: Item[]
  actualPercent: number
  isDrifting: boolean
}

let api: Api
let asset: string
let account: string

// an asset bought for 4000 and now worth 5000, and an account with 1000
beforeEach(async () => {
  api = (await createUser()).api
  account = await createAccount(api, { balance: 1000, date: '2026-01-01' })
  asset = await createAsset(api)
  await api.post('/api/transactions', {
    name: 'Zakup',
    type: 'investment_buy',
    amount: 4000,
    date: '2026-02-01',
    assetId: asset,
  })
  await api.post(`/api/investments/assets/${asset}/snapshots`, {
    value: 5000,
    date: '2026-03-01',
  })
})

const createPortfolio = async (name: string) => {
  await api.post('/api/investments/portfolios', { name })
  const list = (await api.get('/api/investments/portfolios')).data
  return list.find((p: { name: string }) => p.name === name).id as string
}

const portfolio = async (id: string) =>
  (await api.get('/api/investments/portfolios')).data.find(
    (p: { id: string }) => p.id === id
  ) as { sections: Section[]; totalValue: number; totalGain: number }

const itemOf = async (portfolioId: string, holdingId: string) =>
  (await portfolio(portfolioId)).sections
    .flatMap((s) => s.items)
    .find((i) => i.holding.id === holdingId)!

const addItem = (portfolioId: string, body: object) =>
  api.post(`/api/investments/portfolios/${portfolioId}/items`, body)

describe('portfolio items', () => {
  it('take the whole holding, its value and gain', async () => {
    const p = await createPortfolio('A')
    await addItem(p, { assetId: asset })
    await addItem(p, { accountId: account })

    expect(await itemOf(p, asset)).toMatchObject({ value: 5000, gain: 1000 })
    expect(await itemOf(p, account)).toMatchObject({ value: 1000, gain: 0 })
    expect((await portfolio(p)).totalValue).toBe(6000)
  })

  it('share a holding: the whole is what other portfolios leave', async () => {
    const whole = await createPortfolio('A')
    const part = await createPortfolio('B')
    await addItem(whole, { assetId: asset })
    await addItem(part, { assetId: asset, allocatedAmount: 2000 })

    expect((await itemOf(part, asset)).value).toBe(2000)
    expect((await itemOf(whole, asset)).value).toBe(3000)
  })

  it('refuse a holding twice, two wholes or more than there is', async () => {
    const a = await createPortfolio('A')
    const b = await createPortfolio('B')
    const c = await createPortfolio('C')
    await addItem(a, { assetId: asset })
    await addItem(b, { assetId: asset, allocatedAmount: 2000 })

    const twice = await addItem(b, { assetId: asset, allocatedAmount: 1 })
    expect([twice.status, twice.code]).toEqual([
      409,
      'ITEM_ALREADY_IN_PORTFOLIO',
    ])
    const secondWhole = await addItem(c, { assetId: asset })
    expect([secondWhole.status, secondWhole.code]).toEqual([
      422,
      'ITEM_WHOLE_TAKEN',
    ])
    const tooMuch = await addItem(c, { assetId: asset, allocatedAmount: 3500 })
    expect([tooMuch.status, tooMuch.code]).toEqual([
      422,
      'ITEM_EXCEEDS_HOLDING',
    ])
  })

  it('split the gain by weights up to 100%', async () => {
    const a = await createPortfolio('A')
    const b = await createPortfolio('B')
    await addItem(a, { assetId: asset, allocatedAmount: 2500, gainWeight: 60 })

    expect((await itemOf(a, asset)).gain).toBe(600)
    const over = await addItem(b, {
      assetId: asset,
      allocatedAmount: 2500,
      gainWeight: 50,
    })
    expect([over.status, over.code]).toEqual([422, 'ITEM_GAIN_WEIGHT_EXCEEDED'])
  })
})

describe('portfolio sections', () => {
  it('group items and flag a drift past the allowed deviation', async () => {
    const p = await createPortfolio('A')
    await api.post(`/api/investments/portfolios/${p}/sections`, {
      name: 'Akcje',
      targetPercent: 50,
      maxDeviation: 5,
    })
    const group = (await portfolio(p)).sections.find((s) => s.name === 'Akcje')!
    await addItem(p, { assetId: asset, sectionId: group.id })
    await addItem(p, { accountId: account, targetPercent: 50, maxDeviation: 5 })

    const { sections } = await portfolio(p)
    const shares = sections.map((s) => [s.name, s.actualPercent, s.isDrifting])
    expect(shares).toEqual(
      expect.arrayContaining([
        ['Akcje', expect.closeTo(83.33, 1), true],
        [null, expect.closeTo(16.67, 1), true],
      ])
    )
  })

  it('refuse an item placed in a single loose section', async () => {
    const p = await createPortfolio('A')
    await addItem(p, { accountId: account })
    const [loose] = (await portfolio(p)).sections
    const res = await addItem(p, { assetId: asset, sectionId: loose!.id })
    expect([res.status, res.code]).toEqual([422, 'SECTION_NOT_GROUP'])
  })
})
