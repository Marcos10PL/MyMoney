import { and, count, eq, isNotNull, isNull, not, or } from 'drizzle-orm'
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
} from '~~/server/db/schema'

// the user's own value, else the defaults row's; none: no limit
const limitOf = async (
  user: UserScope,
  resource: LimitResource,
  executor: Executor
) => {
  const rows = await executor
    .select()
    .from(userLimits)
    .where(or(eq(userLimits.userId, user.userId), isNull(userLimits.userId)))

  const defaults = rows.find((r) => r.userId === null)
  if (!defaults) console.warn('user_limits: no defaults row, nothing limited')

  const own = rows.find((r) => r.userId === user.userId)
  return own?.[resource] ?? defaults?.[resource] ?? null
}

// what a limit counts; scopeId: the asset or portfolio a *Per* one counts in
const COUNTERS: Record<
  LimitResource,
  (user: UserScope, scopeId: string, executor: Executor) => Promise<number>
> = {
  transactions: (user, _, ex) =>
    ex.$count(
      transactions,
      user.own(
        transactions,
        not(
          and(
            eq(transactions.type, TRANSACTION_TYPES.TRANSFER),
            isNull(transactions.toAccountId)
          )!
        )
      )
    ),
  accounts: (user, _, ex) => ex.$count(accounts, user.own(accounts)),
  banks: (user, _, ex) => ex.$count(banks, user.own(banks)),
  categories: (user, _, ex) => ex.$count(categories, user.own(categories)),
  assets: (user, _, ex) => ex.$count(assets, user.own(assets)),
  portfolios: (user, _, ex) => ex.$count(portfolios, user.own(portfolios)),
  snapshotsPerAsset: (_, assetId, ex) =>
    ex.$count(assetSnapshots, eq(assetSnapshots.assetId, assetId)),
  // the groups only: a loose section is made by the app itself
  sectionsPerPortfolio: (_, portfolioId, ex) =>
    ex.$count(
      portfolioSections,
      and(
        eq(portfolioSections.portfolioId, portfolioId),
        isNotNull(portfolioSections.name)
      )
    ),
  itemsPerPortfolio: async (_, portfolioId, ex) => {
    const [row] = await ex
      .select({ n: count() })
      .from(portfolioItems)
      .innerJoin(
        portfolioSections,
        eq(portfolioItems.sectionId, portfolioSections.id)
      )
      .where(eq(portfolioSections.portfolioId, portfolioId))
    return row?.n ?? 0
  },
}

// before adding one more; counted in the caller's transaction
export const requireBelowLimit = async (
  user: UserScope,
  resource: LimitResource,
  {
    scopeId = '',
    executor = db,
  }: { scopeId?: string; executor?: Executor } = {}
) => {
  const max = await limitOf(user, resource, executor)

  if (max == null) return
  if ((await COUNTERS[resource](user, scopeId, executor)) >= max)
    throw apiError(403, ERROR_CODES.LIMIT_REACHED, { resource, max })
}
