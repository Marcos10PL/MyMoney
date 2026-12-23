import {
  check,
  index,
  integer,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from './users'
import { assets } from './assets'
import { accounts } from './accounts'
import { sql } from 'drizzle-orm'

export const portfolios = pgTable(
  'portfolios',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    name: text('name').notNull(),
    description: text('description'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('portfolios_user_id_idx').on(t.userId)]
)

export const allocationModeEnum = pgEnum('allocation_mode', ['value', 'cost'])

// named: a group with one target; unnamed: one item shown as itself
export const portfolioSections = pgTable(
  'portfolio_sections',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    portfolioId: uuid('portfolio_id')
      .notNull()
      .references(() => portfolios.id, { onDelete: 'cascade' }),

    name: text('name'),
    position: integer('position').notNull().default(0),

    targetPercent: numeric('target_percent', { precision: 5, scale: 2 }),
    maxDeviation: numeric('max_deviation', { precision: 5, scale: 2 }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [index('portfolio_sections_portfolio_id_idx').on(t.portfolioId)]
)

// allocatedAmount null: the whole, what the other portfolios leave
export const portfolioItems = pgTable(
  'portfolio_items',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    sectionId: uuid('section_id')
      .notNull()
      .references(() => portfolioSections.id, { onDelete: 'cascade' }),
    assetId: uuid('asset_id').references(() => assets.id, {
      onDelete: 'cascade',
    }),
    accountId: uuid('account_id').references(() => accounts.id, {
      onDelete: 'cascade',
    }),

    allocatedAmount: numeric('allocated_amount', { precision: 15, scale: 2 }),
    allocationMode: allocationModeEnum('allocation_mode')
      .notNull()
      .default('value'),
    // the share of the asset's gain counted here (several portfolios)
    gainWeight: numeric('gain_weight', { precision: 5, scale: 2 }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('portfolio_items_section_id_idx').on(t.sectionId),
    index('portfolio_items_asset_id_idx').on(t.assetId),
    index('portfolio_items_account_id_idx').on(t.accountId),
    check(
      'portfolio_items_one_holding',
      sql`(${t.assetId} is null) <> (${t.accountId} is null)`
    ),
  ]
)
