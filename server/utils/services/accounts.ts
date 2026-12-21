import { and, eq, inArray, ne, or, sql } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '~~/server/db/conn'
import { accounts, banks, transactions } from '~~/server/db/schema'
import type { AccountBody } from '#shared/schemas'

export const computeAccountBalances = async (
  user: UserScope
): Promise<Record<string, number>> => {
  const rows = await db
    .select({
      accountId: transactions.accountId,
      balance: sql<string>`sum(${balanceDeltaSql})`,
    })
    .from(transactions)
    .where(user.own(transactions))
    .groupBy(transactions.accountId)

  return Object.fromEntries(rows.map((r) => [r.accountId, toNum(r.balance)]))
}

export const listAccounts = async (user: UserScope): Promise<Account[]> => {
  const [result, balances, usage] = await Promise.all([
    db
      .select()
      .from(accounts)
      .leftJoin(banks, eq(accounts.bankId, banks.id))
      .where(user.own(accounts))
      .orderBy(accounts.createdAt),
    computeAccountBalances(user),
    countAccountUsage(user),
  ])

  return result.map(({ accounts, banks }) =>
    mapAccountToDTO(
      accounts,
      banks,
      balances[accounts.id] ?? 0,
      usage[accounts.id] ?? 0
    )
  )
}

const accountFields = (body: AccountBody) => ({
  bankId: body.bankId ?? null,
  name: body.name,
  description: body.description ?? null,
  type: body.type,
  endDate: body.endDate ? new Date(body.endDate) : null,
  isActive: body.isActive,
})

// the user's own bank; the reply shows it too
const ownBank = async (user: UserScope, bankId: string | null | undefined) => {
  if (!bankId) return null
  const [bank] = await db.select().from(banks).where(user.one(banks, bankId))
  if (!bank) throw apiError(404, ERROR_CODES.BANK_NOT_FOUND)
  return bank
}

export const createAccount = async (
  user: UserScope,
  body: AccountBody
): Promise<Account> => {
  const bank = await ownBank(user, body.bankId)
  const [account] = await db
    .insert(accounts)
    .values({ userId: user.userId, ...accountFields(body) })
    .returning()
  if (!account) throw apiError(500, ERROR_CODES.SAVE_FAILED)
  return mapAccountToDTO(account, bank)
}

export const updateAccount = async (
  user: UserScope,
  id: string,
  body: AccountBody
): Promise<Account> => {
  const bank = await ownBank(user, body.bankId)
  const [account] = await db
    .update(accounts)
    .set(accountFields(body))
    .where(user.one(accounts, id))
    .returning()
  if (!account) throw apiError(404, ERROR_CODES.ACCOUNT_NOT_FOUND)
  return mapAccountToDTO(account, bank)
}

const ownSide = alias(transactions, 'own_side')

// the other halves of its transfers: left, they'd change those balances
const otherSidesOf = (user: UserScope, id: string) =>
  user.own(
    transactions,
    eq(transactions.type, TRANSACTION_TYPES.TRANSFER),
    ne(transactions.accountId, id),
    or(
      eq(transactions.toAccountId, id),
      inArray(
        transactions.transactionId,
        db
          .select({ id: ownSide.id })
          .from(ownSide)
          .where(
            and(
              eq(ownSide.userId, user.userId),
              eq(ownSide.accountId, id),
              eq(ownSide.type, TRANSACTION_TYPES.TRANSFER)
            )
          )
      )
    )
  )

export const accountTransferImpact = async (
  user: UserScope,
  id: string
): Promise<AccountTransferImpact[]> =>
  db
    .select({
      id: accounts.id,
      name: accounts.name,
      change: sql<number>`-sum(${balanceDeltaSql})`.mapWith(Number),
    })
    .from(transactions)
    .innerJoin(accounts, eq(transactions.accountId, accounts.id))
    .where(otherSidesOf(user, id))
    .groupBy(accounts.id, accounts.name)
    .orderBy(accounts.name)

export const deleteAccount = async (
  user: UserScope,
  id: string,
  withTransfers: boolean
) => {
  await db.transaction(async (tx) => {
    if (withTransfers) {
      await tx.delete(transactions).where(otherSidesOf(user, id))
    } else {
      const [transfer] = await tx
        .select({ id: transactions.id })
        .from(transactions)
        .where(otherSidesOf(user, id))
        .limit(1)
      if (transfer) throw apiError(409, ERROR_CODES.ACCOUNT_HAS_TRANSFERS)
    }
    const [account] = await tx
      .delete(accounts)
      .where(user.one(accounts, id))
      .returning({ id: accounts.id })
    if (!account) throw apiError(404, ERROR_CODES.ACCOUNT_NOT_FOUND)
    await dropEmptyLooseSections(user, tx)
  })
}
