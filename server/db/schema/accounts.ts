import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { users } from './users'
import { banks } from './banks'

export const accountTypesEnum = pgEnum('account_types', [
  'bank',
  'investment',
  'cash',
  'other',
])

export const accounts = pgTable(
  'accounts',
  {
    id: uuid('id').primaryKey().defaultRandom(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    bankId: uuid('bank_id').references(() => banks.id, {
      onDelete: 'set null',
    }),

    name: text('name').notNull(),
    description: text('description'),
    type: accountTypesEnum('type').notNull(),

    // a deposit's maturity: the dashboard counts down to it
    endDate: timestamp('end_date', { withTimezone: true }),

    isActive: boolean('is_active').notNull().default(true),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull()
      .$onUpdate(() => new Date()),
  },
  (table) => [
    index('accounts_user_id_idx').on(table.userId),
    index('accounts_bank_id_idx').on(table.bankId),
  ]
)
