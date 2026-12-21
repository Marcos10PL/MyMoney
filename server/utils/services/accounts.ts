import {
  and,
  asc,
  eq,
  gt,
  inArray,
  lte,
  ne,
  or,
  sql,
  type SQL,
} from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db } from '~~/server/db/conn'
import { accounts, banks, transactions } from '~~/server/db/schema'
import type { AccountBody, ReconcileBody } from '#shared/schemas'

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

export const openingOf = (user: UserScope, accountId: string) =>
  user.own(
    transactions,
    eq(transactions.accountId, accountId),
    eq(transactions.isOpening, true)
  )

const listOpenings = async (
  user: UserScope,
  executor: Executor = db,
  accountId?: string
) => {
  const rows = await executor
    .select({
      accountId: transactions.accountId,
      amount: transactions.amount,
      date: transactions.date,
    })
    .from(transactions)
    .where(
      accountId
        ? openingOf(user, accountId)
        : user.own(transactions, eq(transactions.isOpening, true))
    )
  return new Map(
    rows.map((r) => [
      r.accountId,
      { amount: toNum(r.amount), date: utcDay(r.date) },
    ])
  )
}

// an account's reconciles; one stands per day, the last one made
const reconciles = (
  user: UserScope,
  accountId: string,
  ...more: (SQL | undefined)[]
) =>
  user.own(
    transactions,
    eq(transactions.accountId, accountId),
    eq(transactions.type, TRANSACTION_TYPES.ADJUSTMENT),
    eq(transactions.isOpening, false),
    ...more
  )

const onDay = (day: string) => eq(transactions.date, new Date(day))

// at the end of the day; without one, everything booked
const accountBalance = async (
  user: UserScope,
  id: string,
  day?: string,
  executor: Executor = db
) => {
  const [row] = await executor
    .select({ balance: sql<string>`sum(${balanceDeltaSql})` })
    .from(transactions)
    .where(
      user.own(
        transactions,
        eq(transactions.accountId, id),
        day ? lte(transactions.date, new Date(day)) : undefined
      )
    )
  return toNum(row?.balance)
}

type BalancePoint = { accountId: string | null; date: Date }

// changes before a reconcile's day move its amount; same-day ones move the balance
export const keepReconciles = async (
  user: UserScope,
  executor: Executor,
  points: BalancePoint[],
  changing?: SQL
) => {
  const all = changing
    ? [
        ...points,
        ...(await executor
          .select({
            accountId: transactions.accountId,
            date: transactions.date,
          })
          .from(transactions)
          .where(changing)),
      ]
    : points
  const earliest = new Map<string, Date>()
  for (const { accountId, date } of all) {
    const day = accountId && earliest.get(accountId)
    if (accountId && (!day || date < day)) earliest.set(accountId, date)
  }

  const pinned: {
    id: string
    accountId: string
    onDay: string
    amount: string
    target: number
  }[] = []
  for (const [accountId, day] of earliest) {
    const rows = await executor
      .select({
        id: transactions.id,
        date: transactions.date,
        amount: transactions.amount,
      })
      .from(transactions)
      .where(reconciles(user, accountId, gt(transactions.date, day)))
      .orderBy(asc(transactions.date))
    for (const row of rows) {
      const onDay = utcDay(row.date)
      const target = await accountBalance(user, accountId, onDay, executor)
      pinned.push({ id: row.id, amount: row.amount, accountId, onDay, target })
    }
  }

  // earlier first: each one's fix moves the balances after it
  return async () => {
    for (const { id, accountId, onDay, amount, target } of pinned) {
      const drift = roundTo(
        target - (await accountBalance(user, accountId, onDay, executor))
      )
      if (!drift) continue
      await executor
        .update(transactions)
        .set({ amount: String(roundTo(toNum(amount) + drift)) })
        .where(user.one(transactions, id))
    }
  }
}

export const listAccounts = async (user: UserScope): Promise<Account[]> => {
  const [result, balances, usage, openings] = await Promise.all([
    db
      .select()
      .from(accounts)
      .leftJoin(banks, eq(accounts.bankId, banks.id))
      .where(user.own(accounts))
      .orderBy(accounts.createdAt),
    computeAccountBalances(user),
    countAccountUsage(user),
    listOpenings(user),
  ])

  return result.map(({ accounts, banks }) =>
    mapAccountToDTO(accounts, banks, {
      balance: balances[accounts.id] ?? 0,
      usageCount: usage[accounts.id] ?? 0,
      opening: openings.get(accounts.id) ?? null,
    })
  )
}

const OPENING_NAME = 'Saldo początkowe'

// undefined leaves it; 0 or null drops it; else one row, moved in place
const saveOpening = async (
  user: UserScope,
  accountId: string,
  body: AccountBody,
  executor: Executor
) => {
  if (body.openingBalance === undefined) return
  const fields = {
    amount: String(body.openingBalance),
    date: new Date(body.openingDate ?? todayIso()),
  }
  const keep = await keepReconciles(
    user,
    executor,
    [{ accountId, date: fields.date }],
    openingOf(user, accountId)
  )
  if (!body.openingBalance) {
    await executor.delete(transactions).where(openingOf(user, accountId))
    return keep()
  }
  const [moved] = await executor
    .update(transactions)
    .set(fields)
    .where(openingOf(user, accountId))
    .returning({ id: transactions.id })
  if (!moved)
    await executor.insert(transactions).values({
      userId: user.userId,
      accountId,
      name: OPENING_NAME,
      type: TRANSACTION_TYPES.ADJUSTMENT,
      isOpening: true,
      ...fields,
    })
  await keep()
}

// the saved account as the list shows it: the opening moves its balance
const savedAccount = async (
  user: UserScope,
  account: AppAccount,
  bank: AppBank | null,
  executor: Executor
) => {
  const [balance, openings] = await Promise.all([
    accountBalance(user, account.id, undefined, executor),
    listOpenings(user, executor, account.id),
  ])
  return mapAccountToDTO(account, bank, {
    balance,
    opening: openings.get(account.id) ?? null,
  })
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
  return db.transaction(async (tx) => {
    await requireBelowLimit(user, 'accounts', { executor: tx })
    const [account] = await tx
      .insert(accounts)
      .values({ userId: user.userId, ...accountFields(body) })
      .returning()
    if (!account) throw apiError(500, ERROR_CODES.SAVE_FAILED)
    await saveOpening(user, account.id, body, tx)
    return savedAccount(user, account, bank, tx)
  })
}

export const updateAccount = async (
  user: UserScope,
  id: string,
  body: AccountBody
): Promise<Account> => {
  const bank = await ownBank(user, body.bankId)
  return db.transaction(async (tx) => {
    const [account] = await tx
      .update(accounts)
      .set(accountFields(body))
      .where(user.one(accounts, id))
      .returning()
    if (!account) throw apiError(404, ERROR_CODES.ACCOUNT_NOT_FOUND)
    await saveOpening(user, id, body, tx)
    return savedAccount(user, account, bank, tx)
  })
}

// balance: what a reconcile starts from, without the day's reconciles and
// the one it replaces; reconciled: with them, the real balance last entered
export const accountBalanceOn = async (
  user: UserScope,
  id: string,
  query: { date: string; exclude?: string }
) => {
  const replaced = or(
    reconciles(user, id, onDay(query.date)),
    query.exclude ? eq(transactions.id, query.exclude) : undefined
  )!
  const [[row]] = await Promise.all([
    db
      .select({
        balance: sql<string>`sum(${balanceDeltaSql}) filter (where not (${replaced}))`,
        reconciled: sql<string>`sum(${balanceDeltaSql})`,
      })
      .from(transactions)
      .where(
        user.own(
          transactions,
          eq(transactions.accountId, id),
          lte(transactions.date, new Date(query.date))
        )
      ),
    user.requireOwned({ accounts: [id] }),
  ])
  return { balance: toNum(row?.balance), reconciled: toNum(row?.reconciled) }
}

// Postgres 23505, as Drizzle wraps it in its query error
const isUniqueViolation = (error: unknown) =>
  (error as { cause?: { code?: string } })?.cause?.code === '23505'

// books the difference to the real balance (0 when it matches), in
// place of the reconcile being changed and of the day's other reconciles
export const reconcileAccount = async (
  user: UserScope,
  id: string,
  body: ReconcileBody
) => {
  const replacedOne = body.replaceId
    ? reconciles(user, id, eq(transactions.id, body.replaceId))
    : undefined

  await db
    .transaction(async (tx) => {
      await user.requireOwned({ accounts: [id] }, tx)
      const days = [new Date(body.date)]
      if (replacedOne) {
        const [old] = await tx
          .select({ date: transactions.date })
          .from(transactions)
          .where(replacedOne)
        if (!old) throw apiError(404, ERROR_CODES.TRANSACTION_NOT_FOUND)
        days.push(old.date)
      }
      const keep = await keepReconciles(
        user,
        tx,
        days.map((date) => ({ accountId: id, date }))
      )

      await tx
        .delete(transactions)
        .where(or(reconciles(user, id, onDay(body.date)), replacedOne))

      const difference = roundTo(
        body.balance - (await accountBalance(user, id, body.date, tx))
      )
      // kept at 0 too: the day's balance stays confirmed
      await tx.insert(transactions).values({
        userId: user.userId,
        accountId: id,
        name: 'Wyrównanie salda',
        type: TRANSACTION_TYPES.ADJUSTMENT,
        amount: String(difference),
        date: new Date(body.date),
      })
      await keep()
    })
    .catch((e) => {
      // the same day reconciled at once from elsewhere
      if (isUniqueViolation(e)) throw apiError(409, ERROR_CODES.CONCURRENT_EDIT)
      throw e
    })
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
): Promise<AccountTransferImpact[]> => {
  const [rows] = await Promise.all([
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
      .orderBy(accounts.name),
    user.requireOwned({ accounts: [id] }),
  ])
  return rows
}

export const deleteAccount = async (
  user: UserScope,
  id: string,
  withTransfers: boolean
) => {
  await db.transaction(async (tx) => {
    if (withTransfers) {
      const keep = await keepReconciles(user, tx, [], otherSidesOf(user, id))
      await tx.delete(transactions).where(otherSidesOf(user, id))
      await keep()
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
