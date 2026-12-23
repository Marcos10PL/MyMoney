import { sql } from 'drizzle-orm'
import {
  type AnyPgColumn,
  boolean,
  check,
  index,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from './users'
import { accounts } from './accounts'
import { categories } from './categories'
import { assets } from './assets'

export const transactionTypeEnum = pgEnum('transaction_type', [
  'income',
  'expense',
  'transfer',
  'loan_given',
  'loan_returned',
  'investment_buy',
  'investment_sell',
  'adjustment',
])

export const transactions = pgTable(
  'transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    name: text('name').notNull(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    // null: a trade from outside the app, no balance moves
    accountId: uuid('account_id').references(() => accounts.id, {
      onDelete: 'cascade',
    }),
    categoryId: uuid('category_id').references(() => categories.id, {
      onDelete: 'set null',
    }),

    toAccountId: uuid('to_account_id').references(() => accounts.id, {
      onDelete: 'set null',
    }),

    transactionId: uuid('transaction_id').references(
      (): AnyPgColumn => transactions.id,
      {
        onDelete: 'set null',
      }
    ),

    counterparty: text('counterparty'),

    assetId: uuid('asset_id').references((): AnyPgColumn => assets.id, {
      onDelete: 'set null',
    }),

    type: transactionTypeEnum('type').notNull(),
    // positive; signed only for an adjustment
    amount: numeric('amount', { precision: 12, scale: 2 }).notNull(),
    // the adjustment that sets an account's starting balance
    isOpening: boolean('is_opening').notNull().default(false),
    description: text('description'),

    date: timestamp('date', { withTimezone: true }).notNull(),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (t) => [
    index('transactions_user_id_idx').on(t.userId),
    index('transactions_account_id_idx').on(t.accountId),
    index('transactions_category_id_idx').on(t.categoryId),
    index('transactions_date_idx').on(t.date),
    index('transactions_type_idx').on(t.type),
    index('transactions_asset_id_idx').on(t.assetId),
    uniqueIndex('transactions_opening_idx')
      .on(t.accountId)
      .where(sql`${t.isOpening}`),
    // one reconcile per account and day: a new one replaces it
    uniqueIndex('transactions_reconcile_day_idx')
      .on(t.accountId, t.date)
      .where(sql`${t.type} = 'adjustment' and not ${t.isOpening}`),
    check(
      'transactions_date_is_day',
      sql`${t.date} = date_trunc('day', ${t.date}, 'UTC')`
    ),
  ]
)
