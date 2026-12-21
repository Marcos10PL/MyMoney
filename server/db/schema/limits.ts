import { integer, pgTable, unique, uuid } from 'drizzle-orm/pg-core'
import { users } from './users'

// the row without a user holds everyone's defaults; a user's row overrides
// them, an empty column keeps the default; no row or column: no limit
export const userLimits = pgTable(
  'user_limits',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id, {
      onDelete: 'cascade',
    }),
    transactions: integer('transactions'),
    accounts: integer('accounts'),
    banks: integer('banks'),
    categories: integer('categories'),
    assets: integer('assets'),
    snapshotsPerAsset: integer('snapshots_per_asset'),
    portfolios: integer('portfolios'),
    sectionsPerPortfolio: integer('sections_per_portfolio'),
    itemsPerPortfolio: integer('items_per_portfolio'),
  },
  (t) => [unique('user_limits_user_id_unique').on(t.userId).nullsNotDistinct()]
)
