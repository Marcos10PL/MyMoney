import { describe, expect, it } from 'vitest'
import { createUser } from './client'
import { createAccount } from './fixtures'

describe('search', () => {
  it('finds records by part of the name', async () => {
    const { api } = await createUser()
    await api.post('/api/accounts', {
      name: 'Konto oszczędnościowe',
      type: 'bank',
    })
    await api.post('/api/investments/portfolios', { name: 'Emerytura' })

    const found = (await api.get('/api/search?q=oszcz')).data
    expect(found.accounts.map((a: { name: string }) => a.name)).toEqual([
      'Konto oszczędnościowe',
    ])
    expect(found.portfolios).toEqual([])
    expect((await api.get('/api/search?q=e')).status).toBe(400)
  })
})

describe('preferences', () => {
  it('merge changes and refuse unknown keys', async () => {
    const { api } = await createUser()
    const patch = (body: object) => api.patch('/api/preferences', body)

    expect((await patch({ theme: 'dark' })).status).toBe(200)
    expect((await patch({ hideAmounts: true })).status).toBe(200)
    expect((await api.get('/api/preferences')).data).toEqual({
      theme: 'dark',
      hideAmounts: true,
    })
    expect((await patch({ colour: 'red' })).status).toBe(400)
  })
})

describe('accounts', () => {
  it('report balance, usage and opening', async () => {
    const { api } = await createUser()
    const id = await createAccount(api, { balance: 250, date: '2026-01-01' })
    const [account] = (await api.get('/api/accounts')).data
    expect(account).toMatchObject({
      id,
      balance: 250,
      opening: { amount: 250, date: '2026-01-01' },
    })
  })
})
