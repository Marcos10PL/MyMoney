import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { createUser, type Api } from './client'
import { createAccount, createAsset, createCategory, expense } from './fixtures'

const API = fileURLToPath(new URL('../../server/api', import.meta.url))

const routes = readdirSync(API, { recursive: true, encoding: 'utf8' })
  .map((file) => file.replaceAll('\\', '/'))
  .filter((file) => file.includes('[') && file.endsWith('.ts'))
  .map((file) => {
    const [, path, method] = file.match(/^(.*?)(?:\/index)?\.(\w+)\.ts$/)!
    return { method: method!.toUpperCase(), path: `/api/${path}` }
  })

// which record a param names: the folder before it, or its own name
const PARAM_RECORD: Record<string, string> = {
  accounts: 'account',
  banks: 'bank',
  categories: 'category',
  transactions: 'transaction',
  assets: 'asset',
  portfolios: 'portfolio',
  snapshotId: 'snapshot',
  sectionId: 'section',
  itemId: 'item',
}

// a valid body, so the request reaches the ownership check
const bodyFor = (path: string, own: Record<string, string>) => {
  const day = '2026-03-01'
  if (path.endsWith('/reconcile')) return { balance: 1, date: day }
  if (path.endsWith('/snapshots')) return { value: 1, date: day }
  if (path.endsWith('/snapshots/[snapshotId]')) return { value: 1 }
  if (path.endsWith('/items')) return { assetId: own.asset }
  if (path.endsWith('/items/[itemId]')) return {}
  if (path.includes('/sections')) return { name: 'X' }
  if (path.startsWith('/api/accounts')) return { name: 'X', type: 'bank' }
  if (path.startsWith('/api/banks')) return { name: 'X' }
  if (path.startsWith('/api/categories')) return { name: 'X', type: 'expense' }
  if (path.startsWith('/api/transactions'))
    return expense(own.account!, own.category!, 1, day)
  if (path.includes('/assets')) return { name: 'X', type: 'etf' }
  if (path.includes('/portfolios')) return { name: 'X' }
  throw new Error(`No test body for ${path}: add one`)
}

const createRecords = async (api: Api) => {
  const bank = (await api.post('/api/banks', { name: 'Bank' })).data.id
  const account = await createAccount(api)
  const category = await createCategory(api)
  await api.post(
    '/api/transactions',
    expense(account, category, 10, '2026-03-01')
  )
  const transaction = (await api.get('/api/transactions')).data[0].id
  const asset = await createAsset(api)
  await api.post(`/api/investments/assets/${asset}/snapshots`, { value: 100 })
  const snapshot = (await api.get(`/api/investments/assets/${asset}/snapshots`))
    .data[0].id
  await api.post('/api/investments/portfolios', { name: 'Portfel' })
  const portfolio = (await api.get('/api/investments/portfolios')).data[0].id
  await api.post(`/api/investments/portfolios/${portfolio}/sections`, {
    name: 'Grupa',
  })
  await api.post(`/api/investments/portfolios/${portfolio}/items`, {
    assetId: asset,
  })
  const { sections } = (await api.get('/api/investments/portfolios')).data[0]
  const section = sections.find((s: { name: string }) => s.name === 'Grupa').id
  const item = sections.find((s: { items: unknown[] }) => s.items.length)
    .items[0].id
  return {
    bank,
    account,
    category,
    transaction,
    asset,
    snapshot,
    portfolio,
    section,
    item,
  }
}

const LISTS = {
  accounts: '/api/accounts',
  banks: '/api/banks',
  categories: '/api/categories',
  transactions: '/api/transactions',
  assets: '/api/investments/assets',
  portfolios: '/api/investments/portfolios',
}

const countRecords = async (api: Api) =>
  Object.fromEntries(
    await Promise.all(
      Object.entries(LISTS).map(async ([name, path]) => [
        name,
        (await api.get(path)).data.length,
      ])
    )
  )

describe("another user's records", () => {
  let owner: Api
  let ids: Record<string, string>
  let attacker: Api
  let own: Record<string, string>

  beforeAll(async () => {
    const setup = async () => {
      const { api } = await createUser()
      return { api, records: await createRecords(api) }
    }
    const [a, b] = await Promise.all([setup(), setup()])
    ;[owner, ids, attacker, own] = [a.api, a.records, b.api, b.records]
  })

  it.each(routes)('$method $path answers 404', async ({ method, path }) => {
    const url =
      path.replace(/\[(\w+)\]/g, (_, param: string, offset: number) => {
        const folder = path
          .slice(0, offset - 1)
          .split('/')
          .pop()!
        const record = PARAM_RECORD[param] ?? PARAM_RECORD[folder]
        if (!record) throw new Error(`Unknown param ${param} in ${path}`)
        return ids[record]!
      }) + (method === 'GET' ? '?date=2026-03-01' : '')

    const body =
      method === 'POST' || method === 'PUT' ? bodyFor(path, own) : undefined
    const res = await attacker.request(method, url, body)

    expect(res.status).toBe(404)
  })

  it("leaves the owner's records as they were", async () => {
    expect(await countRecords(owner)).toEqual({
      accounts: 1,
      banks: 1,
      categories: 1,
      transactions: 1,
      assets: 1,
      portfolios: 1,
    })
  })

  it('lists none of them', async () => {
    const search = (await attacker.get('/api/search?q=Port')).data
    expect(search.portfolios.map((p: { id: string }) => p.id)).not.toContain(
      ids.portfolio
    )
    const accounts = (await attacker.get('/api/accounts')).data
    expect(accounts.map((a: { id: string }) => a.id)).toEqual([own.account])
  })
})
