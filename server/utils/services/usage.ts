import { count, gte, isNotNull, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { transactions } from '~~/server/db/schema'

// counted live, so edits and MCP never leave a counter stale
const USAGE_WINDOW_DAYS = 90

const usageSince = () =>
  new Date(Date.now() - USAGE_WINDOW_DAYS * 24 * 60 * 60 * 1000)

export type CategoryUsage = Pick<Category, 'usageCount' | 'transactionsCount'>

export const categoryUsage = async (
  user: UserScope
): Promise<Record<string, CategoryUsage>> => {
  const rows = await db
    .select({
      id: transactions.categoryId,
      recent:
        sql<number>`count(*) filter (where ${transactions.date} >= ${usageSince().toISOString()})`.mapWith(
          Number
        ),
      total: count(),
    })
    .from(transactions)
    .where(user.own(transactions, isNotNull(transactions.categoryId)))
    .groupBy(transactions.categoryId)

  return Object.fromEntries(
    rows.map((r) => [
      r.id,
      {
        usageCount: r.recent,
        transactionsCount: r.total,
      },
    ])
  )
}

// a transfer's destination counts through its incoming row, as any other
export const countAccountUsage = async (user: UserScope) => {
  const rows = await db
    .select({ id: transactions.accountId, n: count() })
    .from(transactions)
    .where(user.own(transactions, gte(transactions.date, usageSince())))
    .groupBy(transactions.accountId)
  return Object.fromEntries(rows.map((r) => [r.id, r.n]))
}
