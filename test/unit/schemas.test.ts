import { describe, expect, it } from 'vitest'
import { reconcileSchema, transactionSchema } from '#shared/schemas'

const ID = '00000000-0000-4000-8000-000000000001'
const OTHER = '00000000-0000-4000-8000-000000000002'
const base = { name: 'Test', amount: 10, date: '2026-03-01', accountId: ID }

const issuesOf = (body: object) => {
  const res = transactionSchema.safeParse(body)
  return res.success ? [] : res.error.issues.map((i) => i.path.join('.'))
}

describe('transactionSchema', () => {
  it('needs a category for income and expense', () => {
    expect(issuesOf({ ...base, type: 'expense' })).toEqual(['categoryId'])
    expect(issuesOf({ ...base, type: 'expense', categoryId: OTHER })).toEqual(
      []
    )
  })

  it('shows every missing field at once', () => {
    const { name: _, amount: __, ...rest } = base
    expect(issuesOf({ ...rest, type: 'expense' })).toEqual(
      expect.arrayContaining(['name', 'amount', 'categoryId'])
    )
  })

  it('refuses a transfer to the same account', () => {
    expect(issuesOf({ ...base, type: 'transfer', toAccountId: ID })).toContain(
      'toAccountId'
    )
  })

  it('takes a trade without an account, from outside the app', () => {
    const res = transactionSchema.parse({
      ...base,
      type: 'investment_buy',
      accountId: undefined,
      assetId: OTHER,
    })
    expect(res.accountId).toBeNull()
  })

  it('needs an account for everything else', () => {
    expect(
      issuesOf({
        ...base,
        type: 'loan_given',
        counterparty: 'X',
        accountId: undefined,
      })
    ).toContain('accountId')
  })

  it('refuses an adjustment: it comes from the account', () => {
    expect(issuesOf({ ...base, type: 'adjustment' })).toContain('type')
  })

  it('takes a day, not a moment', () => {
    expect(
      issuesOf({
        ...base,
        type: 'loan_given',
        counterparty: 'X',
        date: '2026-03-01T14:30:00Z',
      })
    ).toContain('date')
  })

  it('drops fields the type does not use', () => {
    const res = transactionSchema.parse({
      ...base,
      type: 'loan_given',
      counterparty: 'X',
      categoryId: OTHER,
      toAccountId: OTHER,
    })
    expect(res.categoryId).toBeNull()
    expect(res.toAccountId).toBeNull()
  })
})

describe('reconcileSchema', () => {
  it('takes a negative balance', () => {
    expect(
      reconcileSchema.safeParse({ balance: -150.5, date: '2026-03-01' }).success
    ).toBe(true)
  })
})
