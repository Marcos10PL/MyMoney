import { describe, expect, it } from 'vitest'
import { createUser, sql } from './client'
import { createAccount } from './fixtures'

describe('loan returns', () => {
  it('take back at most what remains of the loan', async () => {
    const { api } = await createUser()
    const account = await createAccount(api)
    await api.post('/api/transactions', {
      name: 'Pożyczka',
      type: 'loan_given',
      amount: 100,
      date: '2026-03-01',
      accountId: account,
      counterparty: 'Jan',
    })
    const [loan] = (await api.get('/api/transactions?types=loan_given')).data
    const giveBack = (amount: number) => ({
      name: 'Zwrot',
      type: 'loan_returned',
      amount,
      date: '2026-03-02',
      accountId: account,
      counterparty: 'Jan',
      transactionId: loan.id,
    })

    const tooMuch = await api.post('/api/transactions', giveBack(500))
    expect(tooMuch.status).toBe(400)
    expect(tooMuch.code).toBe('LOAN_RETURN_EXCEEDED')

    expect((await api.post('/api/transactions', giveBack(60))).status).toBe(200)
    const [partial] = (await api.get('/api/transactions?types=loan_returned'))
      .data
    // an edit replaces its own amount
    expect(
      (await api.put(`/api/transactions/${partial.id}`, giveBack(100))).status
    ).toBe(200)
    expect((await api.post('/api/transactions', giveBack(1))).status).toBe(400)
  })
})

describe('limits', () => {
  it('stop creating at a limit set for the user', async () => {
    const { id, api } = await createUser()
    await sql`insert into user_limits (user_id, banks) values (${id}, 2)`

    expect((await api.post('/api/banks', { name: 'A' })).status).toBe(200)
    expect((await api.post('/api/banks', { name: 'B' })).status).toBe(200)
    const third = await api.post('/api/banks', { name: 'C' })

    expect(third.status).toBe(403)
    expect(third.code).toBe('LIMIT_REACHED')
    expect(third.data.params).toEqual({ resource: 'banks', max: 2 })
  })

  it('have defaults from a migration', async () => {
    const [defaults] =
      await sql`select accounts from user_limits where user_id is null`
    expect(defaults?.accounts).toBeGreaterThan(0)
  })
})
