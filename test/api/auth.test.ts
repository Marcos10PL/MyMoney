import { describe, expect, it } from 'vitest'
import { apiClient, createUser, sql } from './client'

describe('access', () => {
  it('refuses a request without a session', async () => {
    expect((await apiClient().get('/api/accounts')).status).toBe(401)
  })

  it('refuses a deleted user whose cookie is still valid', async () => {
    const { id, api } = await createUser()
    expect((await api.get('/api/accounts')).status).toBe(200)

    await sql`update users set deleted_at = now() where id = ${id}`

    expect((await api.get('/api/accounts')).status).toBe(401)
    expect((await api.post('/api/banks', { name: 'Bank' })).status).toBe(401)
  })
})
