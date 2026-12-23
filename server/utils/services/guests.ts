import { randomBytes } from 'node:crypto'
import { and, count, eq, lt, sql } from 'drizzle-orm'
import type { UserSession } from '#auth-utils'
import { db } from '~~/server/db/conn'
import {
  accounts,
  assetSnapshots,
  assets,
  banks,
  categories,
  portfolioItems,
  portfolioSections,
  portfolios,
  transactions,
  userLimits,
  users,
} from '~~/server/db/schema'

const GUEST_TTL_MS = 2 * HOUR_MS

const MAX_GUESTS = 50

const GUEST_LIMITS = {
  transactions: 300,
  accounts: 10,
  banks: 5,
  categories: 20,
  assets: 10,
  snapshotsPerAsset: 30,
  portfolios: 5,
  sectionsPerPortfolio: 10,
  itemsPerPortfolio: 20,
}

const clearData = async (userId: string, executor: Executor) => {
  await executor.delete(transactions).where(eq(transactions.userId, userId))
  await executor.delete(portfolios).where(eq(portfolios.userId, userId))
  await executor.delete(assets).where(eq(assets.userId, userId))
  await executor.delete(accounts).where(eq(accounts.userId, userId))
  await executor.delete(categories).where(eq(categories.userId, userId))
  await executor.delete(banks).where(eq(banks.userId, userId))
}

const seed = async (userId: string, executor: Executor) => {
  const data = buildDemoData(userId)
  await executor.insert(banks).values(data.banks)
  await executor.insert(accounts).values(data.accounts)
  await executor.insert(categories).values(data.categories)
  await executor.insert(assets).values(data.assets)
  await executor.insert(assetSnapshots).values(data.snapshots)
  await executor.insert(transactions).values(data.transactions)
  await executor.insert(portfolios).values(data.portfolios)
  await executor.insert(portfolioSections).values(data.sections)
  await executor.insert(portfolioItems).values(data.items)
}

const removeExpiredGuests = (executor: Executor) =>
  executor
    .delete(users)
    .where(
      and(
        eq(users.role, USER_ROLES.GUEST),
        lt(users.createdAt, new Date(Date.now() - GUEST_TTL_MS))
      )
    )

export const createGuest = async (): Promise<UserSession['user']> => {
  // slow on purpose, so outside the transaction
  const password = await hashPassword(randomBytes(24).toString('hex'))
  return db.transaction(async (tx) => {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtext('guests'))`)
    await removeExpiredGuests(tx)
    const [{ guests } = { guests: 0 }] = await tx
      .select({ guests: count() })
      .from(users)
      .where(eq(users.role, USER_ROLES.GUEST))
    if (guests >= MAX_GUESTS) throw apiError(429, ERROR_CODES.GUESTS_FULL)

    const [user] = await tx
      .insert(users)
      .values({
        login: `gosc-${randomBytes(4).toString('hex')}`,
        password,
        role: USER_ROLES.GUEST,
      })
      .returning({ id: users.id, login: users.login, role: users.role })
    if (!user) throw apiError(500, ERROR_CODES.SAVE_FAILED)
    await tx.insert(userLimits).values({ userId: user.id, ...GUEST_LIMITS })
    await seed(user.id, tx)
    return user
  })
}

export const resetGuest = async (user: UserScope) => {
  if (user.role !== USER_ROLES.GUEST)
    throw apiError(403, ERROR_CODES.GUESTS_ONLY)
  await db.transaction(async (tx) => {
    await clearData(user.userId, tx)
    await seed(user.userId, tx)
  })
}
