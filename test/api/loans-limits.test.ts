import { describe, expect, it } from 'vitest'
import { createUser, sql } from './client'
import { createAccount, createCategory, income } from './fixtures'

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

  it('keep the loan at least as large as what came back', async () => {
    const { api } = await createUser()
    const account = await createAccount(api)
    const lend = (amount: number, type = 'loan_given') => ({
      name: 'Pożyczka',
      type,
      amount,
      date: '2026-03-01',
      accountId: account,
      counterparty: 'Jan',
    })
    await api.post('/api/transactions', lend(200))
    const [loan] = (await api.get('/api/transactions?types=loan_given')).data
    await api.post('/api/transactions', {
      ...lend(100, 'loan_returned'),
      transactionId: loan.id,
    })
    const edit = (body: object) => api.put(`/api/transactions/${loan.id}`, body)

    const below = await edit(lend(50))
    expect([below.status, below.code]).toEqual([400, 'LOAN_BELOW_RETURNED'])
    expect(below.data.params).toEqual({ returned: 100 })
    const salary = await createCategory(api, 'income')
    const retyped = await edit(income(account, salary, 200, '2026-03-01'))
    expect(retyped.code).toBe('LOAN_BELOW_RETURNED')
    // paid back in full
    expect((await edit(lend(100))).status).toBe(200)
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
