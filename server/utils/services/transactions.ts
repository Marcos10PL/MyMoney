import { alias } from 'drizzle-orm/pg-core'
import {
  and,
  asc,
  count,
  desc,
  eq,
  getTableColumns,
  gt,
  gte,
  inArray,
  lte,
  ne,
  or,
  sql,
  sum,
} from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  accounts,
  assets,
  banks,
  categories,
  transactions,
} from '~~/server/db/schema'
import type {
  TransactionSummaryQuery,
  TransactionsQuery,
} from '~~/server/schema/query'
import type { TransactionBody } from '#shared/schemas'

const toAccounts = alias(accounts, 'to_accounts')
const toBanks = alias(banks, 'to_banks')
const tx = alias(transactions, 'tx')

const transferIncomingSql = sql`${transactions.type} = ${TRANSACTION_TYPES.TRANSFER} and ${transactions.toAccountId} is null and ${transactions.transactionId} is not null`

// points back at the outgoing row through transactionId
const incomingSide = (
  userId: string,
  outgoingId: string,
  body: {
    name: string
    toAccountId?: string | null
    amount: number
    date: string
  }
) => ({
  userId,
  name: `Transfer: ${body.name}`,
  accountId: body.toAccountId!,
  categoryId: null,
  toAccountId: null,
  counterparty: null,
  type: TRANSACTION_TYPES.TRANSFER,
  amount: String(body.amount),
  description: null,
  date: new Date(body.date),
  transactionId: outgoingId,
})

// facet: without the category filter, so the other categories stay listed
const filterConditions = (
  user: UserScope,
  { search, ...filters }: TransactionSummaryQuery
) => {
  const conditions = [user.own(transactions)]

  if (search) {
    conditions.push(containsText(transactions.name, search))
  }

  // the list shows a transfer's outgoing row; an unlinked incoming one stays
  conditions.push(sql`not (${transferIncomingSql})`)

  // ...so an account filter matches a transfer from either of its accounts
  if (filters.accountIds && filters.accountIds.length > 0) {
    conditions.push(
      or(
        inArray(transactions.accountId, filters.accountIds),
        and(
          eq(transactions.type, TRANSACTION_TYPES.TRANSFER),
          inArray(transactions.toAccountId, filters.accountIds)
        )
      )!
    )
  }

  if (filters.dateFrom) {
    conditions.push(gte(transactions.date, new Date(filters.dateFrom)))
  }

  if (filters.dateTo) {
    conditions.push(lte(transactions.date, new Date(filters.dateTo)))
  }

  if (filters.types && filters.types.length > 0) {
    conditions.push(inArray(transactions.type, filters.types))
  }

  const facet = [...conditions]

  if (filters.categoryIds && filters.categoryIds.length > 0) {
    conditions.push(inArray(transactions.categoryId, filters.categoryIds))
  }

  return { conditions, facet }
}

export const listTransactions = async (
  user: UserScope,
  query: TransactionsQuery
): Promise<TransactionsPage> => {
  const { page, limit, sortBy, sortOrder, ...filters } = query
  const { conditions } = filterConditions(user, filters)

  // sortBy is one of the columns already (the query schema's enum)
  const sortColumn = sortBy && getTableColumns(transactions)[sortBy]
  const orderBy =
    sortColumn && (sortOrder === 'desc' ? desc(sortColumn) : asc(sortColumn))

  const selectPage = (pageNumber: number) =>
    db
      .select()
      .from(transactions)
      .leftJoin(accounts, eq(transactions.accountId, accounts.id))
      .leftJoin(banks, eq(accounts.bankId, banks.id))
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(toAccounts, eq(transactions.toAccountId, toAccounts.id))
      .leftJoin(toBanks, eq(toAccounts.bankId, toBanks.id))
      .leftJoin(tx, eq(transactions.transactionId, tx.id))
      .leftJoin(assets, eq(transactions.assetId, assets.id))
      .where(and(...conditions))
      .limit(limit)
      .offset((pageNumber - 1) * limit)
      .orderBy(
        orderBy || desc(transactions.date),
        desc(transactions.createdAt),
        desc(transactions.id)
      )

  const [[totals], pageItems] = await Promise.all([
    db
      .select({ total: count() })
      .from(transactions)
      .where(and(...conditions)),
    selectPage(page),
  ])

  const total = totals?.total ?? 0
  // only a page past the end costs a second query
  const totalPages = Math.ceil(total / limit)
  const servedPage = Math.min(page, Math.max(1, totalPages))
  const items = servedPage === page ? pageItems : await selectPage(servedPage)

  return {
    data: items.map((row) =>
      mapTransactionToDTO(
        row.transactions,
        row.accounts,
        row.categories,
        row.to_accounts,
        row.tx,
        row.assets,
        { account: row.banks, toAccount: row.to_banks }
      )
    ),
    pagination: { page: servedPage, limit, total, totalPages },
  }
}

export const transactionsSummary = async (
  user: UserScope,
  query: TransactionSummaryQuery
): Promise<TransactionsSummary> => {
  const { conditions, facet } = filterConditions(user, query)

  const [[totals], categoryRows] = await Promise.all([
    db
      .select({
        incomeSum: sumIf(TRANSACTION_TYPES.INCOME),
        expenseSum: sumIf(TRANSACTION_TYPES.EXPENSE),
      })
      .from(transactions)
      .where(and(...conditions)),
    db
      .select({
        id: categories.id,
        name: categories.name,
        type: transactions.type,
        total: sum(transactions.amount),
        count: count(),
      })
      .from(transactions)
      .innerJoin(categories, eq(transactions.categoryId, categories.id))
      .where(
        and(
          ...facet,
          inArray(transactions.type, [
            TRANSACTION_TYPES.INCOME,
            TRANSACTION_TYPES.EXPENSE,
          ])
        )
      )
      .groupBy(categories.id, categories.name, transactions.type)
      .orderBy(desc(sum(transactions.amount))),
  ])

  return {
    sums: {
      incomeSum: toNum(totals?.incomeSum),
      expenseSum: toNum(totals?.expenseSum),
    },
    categories: categoryRows.map((r) => ({
      id: r.id,
      name: r.name,
      type: r.type as AppCategoryType,
      total: toNum(r.total),
      count: r.count,
    })),
  }
}

const returnedOn = async (
  user: UserScope,
  loanId: string,
  executor: Executor,
  exceptId?: string
) => {
  const [row] = await executor
    .select({ sum: sql<string>`sum(${transactions.amount})` })
    .from(transactions)
    .where(
      user.own(
        transactions,
        eq(transactions.transactionId, loanId),
        eq(transactions.type, TRANSACTION_TYPES.LOAN_RETURNED),
        exceptId ? ne(transactions.id, exceptId) : undefined
      )
    )
  return toNum(row?.sum)
}

// an edited loan stays a loan of at least what came back
const requireLoanCoversReturns = async (
  user: UserScope,
  id: string,
  body: TransactionBody,
  executor: Executor
) => {
  const returned = await returnedOn(user, id, executor)
  if (!returned) return
  if (body.type !== TRANSACTION_TYPES.LOAN_GIVEN || body.amount < returned)
    throw apiError(400, ERROR_CODES.LOAN_BELOW_RETURNED, { returned })
}

// returns, this one included (an edit replaces itself), up to the loan
const requireLoan = async (
  user: UserScope,
  body: TransactionBody,
  executor: Executor,
  editedId?: string
) => {
  const [[loan], returned] = await Promise.all([
    executor
      .select({ amount: transactions.amount })
      .from(transactions)
      .where(
        user.own(
          transactions,
          eq(transactions.id, body.transactionId!),
          eq(transactions.type, TRANSACTION_TYPES.LOAN_GIVEN)
        )
      ),
    returnedOn(user, body.transactionId!, executor, editedId),
  ])

  if (!loan) throw apiError(400, ERROR_CODES.LOAN_NOT_FOUND)
  const remaining = roundTo(toNum(loan.amount) - returned)
  if (body.amount > remaining)
    throw apiError(400, ERROR_CODES.LOAN_RETURN_EXCEEDED, { remaining })
}

// the form offers only matching categories; the API and MCP must check too
const requireCategoryKind = async (
  user: UserScope,
  body: TransactionBody,
  executor: Executor
) => {
  if (!body.categoryId) return
  const [category] = await executor
    .select({ type: categories.type })
    .from(categories)
    .where(user.one(categories, body.categoryId))
    .limit(1)
  if (!category) throw apiError(404, ERROR_CODES.CATEGORY_NOT_FOUND)
  if (category.type !== body.type)
    throw apiError(400, ERROR_CODES.CATEGORY_TYPE_MISMATCH)
}

const transactionFields = (body: TransactionBody) => ({
  name: body.name,
  accountId: body.accountId,
  categoryId: body.categoryId,
  toAccountId: body.toAccountId,
  counterparty: body.counterparty,
  type: body.type,
  amount: String(body.amount),
  description: body.description,
  date: new Date(body.date),
  transactionId:
    body.type === TRANSACTION_TYPES.LOAN_RETURNED
      ? (body.transactionId ?? null)
      : null,
  assetId: body.assetId,
})

// the opening already holds this one: back to its day, by its amount
const shiftOpening = async (
  user: UserScope,
  created: { id: string; accountId: string | null; date: Date },
  executor: Executor
) => {
  if (!created.accountId) return
  const [{ delta } = { delta: '0' }] = await executor
    .select({ delta: sql<string>`${balanceDeltaSql}` })
    .from(transactions)
    .where(user.one(transactions, created.id))
  await executor
    .update(transactions)
    .set({
      date: created.date,
      amount: sql`${transactions.amount} - ${delta}`,
    })
    .where(
      and(
        openingOf(user, created.accountId),
        gt(transactions.date, created.date)
      )
    )
}

export const createTransaction = async (
  user: UserScope,
  body: TransactionBody
): Promise<void> => {
  await db.transaction(async (dbTx) => {
    await user.requireOwned(
      {
        accounts: [body.accountId, body.toAccountId],
        assets: [body.assetId],
      },
      dbTx
    )
    await requireCategoryKind(user, body, dbTx)
    await requireBelowLimit(user, 'transactions', { executor: dbTx })

    if (body.type === TRANSACTION_TYPES.LOAN_RETURNED)
      await requireLoan(user, body, dbTx)

    const keep = await keepReconciles(user, dbTx, [
      { accountId: body.accountId, date: new Date(body.date) },
      { accountId: body.toAccountId, date: new Date(body.date) },
    ])

    const [created] = await dbTx
      .insert(transactions)
      .values({ userId: user.userId, ...transactionFields(body) })
      .returning({
        id: transactions.id,
        accountId: transactions.accountId,
        date: transactions.date,
      })

    if (body.shiftOpening && body.type !== TRANSACTION_TYPES.TRANSFER)
      await shiftOpening(user, created!, dbTx)

    if (body.type === TRANSACTION_TYPES.TRANSFER && body.toAccountId) {
      await dbTx
        .insert(transactions)
        .values(incomingSide(user.userId, created!.id, body))
    }
    await keep()

    if (body.marketValue != null && body.assetId) {
      await upsertAssetSnapshot(
        user,
        body.assetId,
        body.marketValue,
        body.date,
        dbTx
      )
      // the value is the latest valuation: a backdated buy keeps a newer one
      await syncAssetValue(body.assetId, dbTx)
    }
  })
}

export const updateTransaction = async (
  user: UserScope,
  id: string,
  body: TransactionBody
): Promise<void> => {
  await db.transaction(async (dbTx) => {
    const [existing] = await dbTx
      .select({
        type: transactions.type,
        accountId: transactions.accountId,
        toAccountId: transactions.toAccountId,
        date: transactions.date,
      })
      .from(transactions)
      // an adjustment changes through its account
      .where(
        and(
          user.one(transactions, id),
          ne(transactions.type, TRANSACTION_TYPES.ADJUSTMENT)
        )
      )
      .limit(1)

    if (!existing) throw apiError(404, ERROR_CODES.TRANSACTION_NOT_FOUND)

    await user.requireOwned(
      {
        accounts: [body.accountId, body.toAccountId],
        assets: [body.assetId],
      },
      dbTx
    )
    await requireCategoryKind(user, body, dbTx)

    const wasTransfer = existing.type === TRANSACTION_TYPES.TRANSFER
    const isTransfer = body.type === TRANSACTION_TYPES.TRANSFER
    if (wasTransfer !== isTransfer) {
      throw apiError(400, ERROR_CODES.TRANSFER_TYPE_LOCKED)
    }
    if (isTransfer && !existing.toAccountId) {
      throw apiError(400, ERROR_CODES.TRANSFER_EDIT_OUTGOING)
    }

    if (body.type === TRANSACTION_TYPES.LOAN_RETURNED)
      await requireLoan(user, body, dbTx, id)
    if (existing.type === TRANSACTION_TYPES.LOAN_GIVEN)
      await requireLoanCoversReturns(user, id, body, dbTx)

    // both sides of a transfer, before and after
    const keep = await keepReconciles(user, dbTx, [
      { accountId: existing.accountId, date: existing.date },
      { accountId: existing.toAccountId, date: existing.date },
      { accountId: body.accountId, date: new Date(body.date) },
      { accountId: body.toAccountId, date: new Date(body.date) },
    ])

    await dbTx
      .update(transactions)
      .set(transactionFields(body))
      .where(user.one(transactions, id))

    // an unlinked old transfer: a new incoming row would count it twice
    if (isTransfer) {
      const {
        userId: _,
        transactionId: __,
        ...incoming
      } = incomingSide(user.userId, id, body)
      await dbTx
        .update(transactions)
        .set(incoming)
        .where(
          user.own(
            transactions,
            eq(transactions.transactionId, id),
            eq(transactions.type, TRANSACTION_TYPES.TRANSFER)
          )
        )
    }
    await keep()
  })
}

// one statement: the link is `on delete set null`
export const deleteTransaction = async (
  user: UserScope,
  id: string
): Promise<void> => {
  // the row and, for a transfer, its other side
  const deleting = user.own(
    transactions,
    or(
      eq(transactions.id, id),
      sql`${transactions.type} = ${TRANSACTION_TYPES.TRANSFER} and (
        ${transactions.transactionId} = ${id}
        or ${transactions.id} = (
          select t.transaction_id from transactions t
          where t.id = ${id} and t.type = ${TRANSACTION_TYPES.TRANSFER}
        )
      )`
    )
  )

  await db.transaction(async (tx) => {
    const keep = await keepReconciles(user, tx, [], deleting)
    const deleted = await tx
      .delete(transactions)
      .where(deleting)
      .returning({ id: transactions.id })

    if (!deleted.some((r) => r.id === id))
      throw apiError(404, ERROR_CODES.TRANSACTION_NOT_FOUND)
    await keep()
  })
}
