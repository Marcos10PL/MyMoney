import { beforeEach, describe, expect, it } from 'vitest'
import { createUser, sql, type Api } from './client'
import {
  balanceNow,
  createAccount,
  createCategory,
  expense,
  income,
  transfer as transferBetween,
} from './fixtures'

let api: Api
let main: string
let savings: string

beforeEach(async () => {
  api = (await createUser()).api
  main = await createAccount(api, { balance: 1000, date: '2026-01-01' })
  savings = await createAccount(api)
})

const transfer = (amount: number, date = '2026-02-01') =>
  transferBetween(main, savings, amount, date)

const listOf = async (query: string) =>
  (await api.get(`/api/transactions?${query}`)).data

// the list shows only the outgoing side; the incoming one is still reachable by id
const sidesOf = async () => {
  const [outgoing] = await listOf('types=transfer')
  const [incoming] = await sql<{ id: string }[]>`
    select id from transactions where account_id = ${savings} and type = 'transfer'`
  return { outgoing, incoming: incoming! }
}

describe('transfers', () => {
  it('change both sides from the outgoing one only', async () => {
    await api.post('/api/transactions', transfer(300))
    const { outgoing, incoming } = await sidesOf()

    await api.put(`/api/transactions/${outgoing.id}`, transfer(400))
    expect(await balanceNow(api, main)).toBe(600)
    expect(await balanceNow(api, savings)).toBe(400)

    const fromIncoming = await api.put(
      `/api/transactions/${incoming.id}`,
      transfer(1)
    )
    expect([fromIncoming.status, fromIncoming.code]).toEqual([
      400,
      'TRANSFER_EDIT_OUTGOING',
    ])
    const category = await createCategory(api)
    const retyped = await api.put(
      `/api/transactions/${outgoing.id}`,
      expense(main, category, 400, '2026-02-01')
    )
    expect([retyped.status, retyped.code]).toEqual([
      400,
      'TRANSFER_TYPE_LOCKED',
    ])
  })

  it('go away on both sides with either', async () => {
    await api.post('/api/transactions', transfer(300))
    const { incoming } = await sidesOf()
    await api.delete(`/api/transactions/${incoming.id}`)

    expect(await listOf('types=transfer')).toEqual([])
    expect(await balanceNow(api, main)).toBe(1000)
  })

  it('stop an account from going while they stand, unless taken along', async () => {
    await api.post('/api/transactions', transfer(300))
    const refused = await api.delete(`/api/accounts/${savings}`)
    expect([refused.status, refused.code]).toEqual([
      409,
      'ACCOUNT_HAS_TRANSFERS',
    ])

    expect((await api.get(`/api/accounts/${savings}/transfers`)).data).toEqual([
      expect.objectContaining({ id: main, change: 300 }),
    ])
    await api.delete(`/api/accounts/${savings}?withTransfers=true`)
    expect(await balanceNow(api, main)).toBe(1000)
  })
})

describe('categories', () => {
  it('must match the type of the transaction', async () => {
    const income = await createCategory(api, 'income')
    const res = await api.post(
      '/api/transactions',
      expense(main, income, 10, '2026-02-01')
    )
    expect([res.status, res.code]).toEqual([400, 'CATEGORY_TYPE_MISMATCH'])
  })

  it('hand their transactions over, or refuse to go with them', async () => {
    const food = await createCategory(api)
    const other = await createCategory(api, 'expense', 'Inne')
    const salary = await createCategory(api, 'income')
    await api.post('/api/transactions', expense(main, food, 10, '2026-02-01'))

    const refused = await api.delete(`/api/categories/${food}`)
    expect([refused.status, refused.code]).toEqual([
      409,
      'CATEGORY_HAS_TRANSACTIONS',
    ])
    const wrongType = await api.delete(
      `/api/categories/${food}?moveTo=${salary}`
    )
    expect([wrongType.status, wrongType.code]).toEqual([
      400,
      'CATEGORY_MOVE_TARGET_INVALID',
    ])

    await api.delete(`/api/categories/${food}?moveTo=${other}`)
    const [moved] = await listOf('types=expense')
    expect(moved.category.id).toBe(other)
  })
})

describe('opening balance', () => {
  it("moves back to a transaction before it, keeping today's balance", async () => {
    const category = await createCategory(api)
    await api.post('/api/transactions', {
      ...expense(main, category, 100, '2025-12-15'),
      shiftOpening: true,
    })

    expect(await balanceNow(api, main)).toBe(1000)
    const [opening] = await listOf(`accountIds=${main}&types=adjustment`)
    expect([opening.date, Number(opening.amount)]).toEqual(['2025-12-15', 1100])
  })

  it('cannot be edited as a transaction', async () => {
    const [opening] = await listOf(`accountIds=${main}&types=adjustment`)
    const category = await createCategory(api)
    const res = await api.put(
      `/api/transactions/${opening.id}`,
      expense(main, category, 1, '2026-01-01')
    )
    expect(res.status).toBe(404)
  })
})

describe('lists', () => {
  it('filter, page and sum the same set', async () => {
    const food = await createCategory(api)
    const salary = await createCategory(api, 'income')
    for (const day of ['2026-02-01', '2026-02-02', '2026-03-01'])
      await api.post('/api/transactions', expense(main, food, 10, day))
    await api.post('/api/transactions', income(main, salary, 500, '2026-02-10'))

    const february = 'dateFrom=2026-02-01&dateTo=2026-02-28'
    const page = await api.get(
      `/api/transactions?${february}&types=expense&limit=1`
    )
    expect(page.data).toHaveLength(1)
    expect((await api.get(`/api/transactions?${february}`)).data).toHaveLength(
      3
    )
    const summary = (await api.get(`/api/transactions/summary?${february}`))
      .data
    expect(summary.sums).toEqual({ incomeSum: 500, expenseSum: 20 })
  })

  it('count what each debtor still owes', async () => {
    const loan = { name: 'Pożyczka', accountId: main, counterparty: 'Jan' }
    await api.post('/api/transactions', {
      ...loan,
      type: 'loan_given',
      amount: 100,
      date: '2026-02-01',
    })
    const [given] = await listOf('types=loan_given')
    await api.post('/api/transactions', {
      ...loan,
      type: 'loan_returned',
      amount: 40,
      date: '2026-02-05',
      transactionId: given.id,
    })

    expect((await api.get('/api/transactions/debtors')).data).toEqual([
      expect.objectContaining({ counterparty: 'Jan', amountToPay: 60 }),
    ])
  })
})
