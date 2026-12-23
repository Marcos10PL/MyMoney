import { and, eq, inArray, sql, type SQL } from 'drizzle-orm'
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core'
import type { H3Event } from 'h3'
import { db } from '~~/server/db/conn'
import { accounts, assets, categories } from '~~/server/db/schema'

type OwnedTable = PgTable & { id: PgColumn; userId: PgColumn }

export type Executor =
  typeof db | Parameters<Parameters<typeof db.transaction>[0]>[0]

const REFERABLE = {
  accounts: { table: accounts, notFound: ERROR_CODES.ACCOUNT_NOT_FOUND },
  assets: { table: assets, notFound: ERROR_CODES.ASSET_NOT_FOUND },
  categories: { table: categories, notFound: ERROR_CODES.CATEGORY_NOT_FOUND },
}
type Referable = keyof typeof REFERABLE

// every query on a user's table goes through own / one, ids through requireOwned
export const forUser = (userId: string, role: AppUserRole) => ({
  userId,
  role,

  own: (table: OwnedTable, ...more: (SQL | undefined)[]) =>
    and(eq(table.userId, userId), ...more)!,

  one: (table: OwnedTable, id: string) =>
    and(eq(table.id, id), eq(table.userId, userId))!,

  // a foreign id would book on someone else's account: 404 instead
  requireOwned: async (
    refs: Partial<Record<Referable, (string | null | undefined)[]>>,
    executor: Executor = db
  ) => {
    const checks = (Object.keys(refs) as Referable[]).flatMap((name) => {
      const ids = [...new Set(refs[name]!.filter((id): id is string => !!id))]
      return ids.length ? [{ name, ids }] : []
    })
    if (!checks.length) return

    const counts = Object.fromEntries(
      checks.map(({ name, ids }) => {
        const table = REFERABLE[name].table
        return [
          name,
          sql<number>`(select count(*) from ${table} where ${and(inArray(table.id, ids), eq(table.userId, userId))})`.mapWith(
            Number
          ),
        ]
      })
    )
    const [row] = await executor.select(counts).from(sql`(select 1) as one`)
    const missing = checks.find(({ name, ids }) => row?.[name] !== ids.length)
    if (missing) throw apiError(404, REFERABLE[missing.name].notFound)
  },
})

export type UserScope = ReturnType<typeof forUser>

export const userScope = (event: H3Event) => {
  const { id, role } = getEventContext(event).user
  return forUser(id, role)
}
