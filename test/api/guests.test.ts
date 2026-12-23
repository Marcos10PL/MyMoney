import { describe, expect, it } from 'vitest'
import { apiClient, createUser, sql } from './client'

const enterAsGuest = async () => {
  const api = apiClient()
  const res = await api.post('/api/auth/guest')
  expect(res.status).toBe(200)
  return { api, id: res.data.user.id as string }
}

const rowsOf = async (userId: string) => {
  const [row] = await sql<{ n: number }[]>`
    select count(*)::int n from transactions where user_id = ${userId}`
  return row!.n
}

describe('guests', () => {
  it('get sample data that holds together', async () => {
    const { api } = await enterAsGuest()

    const accounts = (await api.get('/api/accounts')).data
    expect(accounts.length).toBeGreaterThan(0)
    for (const a of accounts) expect(a.balance).toBeGreaterThanOrEqual(0)

    const stats = (await api.get('/api/stats')).data
    expect(stats.totals.netWorth).toBeGreaterThan(0)
    expect((await api.get('/api/analysis')).data.months.length).toBeGreaterThan(
      5
    )
  })

  it('leave with their data once expired', async () => {
    const old = await enterAsGuest()
    await sql`update users set created_at = now() - interval '3 hours' where id = ${old.id}`

    await enterAsGuest()

    expect(await sql`select 1 from users where id = ${old.id}`).toHaveLength(0)
    expect(await rowsOf(old.id)).toBe(0)
    expect((await old.api.get('/api/accounts')).status).toBe(401)
  })

  it('restore the sample data', async () => {
    const { api, id } = await enterAsGuest()
    const before = await rowsOf(id)
    await sql`delete from transactions where user_id = ${id} and type = 'expense'`

    expect((await api.post('/api/guest/reset')).status).toBe(200)
    expect(await rowsOf(id)).toBe(before)
  })

  it('have their own, lower limits', async () => {
    const { api } = await enterAsGuest()
    const banks = (await api.get('/api/banks')).data.length
    for (let i = banks; i < 5; i++)
      expect((await api.post('/api/banks', { name: `Bank ${i}` })).status).toBe(
        200
      )

    const res = await api.post('/api/banks', { name: 'Jeden za dużo' })
    expect(res.status).toBe(403)
    expect(res.code).toBe('LIMIT_REACHED')
  })

  it('are the only ones who can reset', async () => {
    const { api } = await createUser()
    const res = await api.post('/api/guest/reset')
    expect(res.status).toBe(403)
    expect(res.code).toBe('GUESTS_ONLY')
  })
})
