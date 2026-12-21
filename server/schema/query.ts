import { z } from 'zod'
import { dayField, idField } from '#shared/schemas/fields'
import { VALIDATION } from '#shared/utils/const'

export const idParamSchema = z.object({
  id: idField,
})

export const portfolioSectionParamSchema = z.object({
  id: idField,
  sectionId: idField,
})

export const portfolioItemParamSchema = z.object({
  id: idField,
  itemId: idField,
})

export const assetSnapshotParamSchema = z.object({
  id: idField,
  snapshotId: idField,
})

export const categoryDeleteQuerySchema = z.object({
  moveTo: idField.optional(),
  withTransactions: z.stringbool().default(false),
})

export const accountDeleteQuerySchema = z.object({
  withTransfers: z.stringbool().default(false),
})

export const balanceOnQuerySchema = z.object({
  date: dayField,
  exclude: idField.optional(),
})

export const assetDeleteQuerySchema = z.object({
  withTrades: z.stringbool().default(false),
})

const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

export const globalSearchQuerySchema = z.object({
  q: z.string().trim().min(2).max(VALIDATION.SEARCH_MAX_LENGTH),
})

export const searchQuerySchema = z.object({
  search: z.string().trim().max(VALIDATION.SEARCH_MAX_LENGTH).optional(),
})

const sortQuerySchema = <T extends string>(keys: [T, ...T[]]) =>
  z.object({
    sortBy: z.enum(keys).optional(),
    sortOrder: z.enum(['asc', 'desc']).default('asc'),
  })

// ?type=a or ?type=a&type=b: one value comes as a string, several as a list
const listParam = <T extends z.ZodType>(item: T) =>
  z.preprocess(
    (val) => (typeof val === 'string' ? [val] : val),
    z.array(item).optional()
  )

const dayParam = z.iso
  .date()
  .refine(isNotBeforeMinDay, { message: `Date cannot be before ${MIN_DATE}` })
  .optional()

export const transactionQueryFiltersSchema = z.object({
  types: listParam(z.enum(TRANSACTION_TYPES)),
  categoryIds: listParam(idField),
  accountIds: listParam(idField),
  dateFrom: dayParam,
  dateTo: dayParam,
})

export const transactionsQuerySchema = z.object({
  ...paginationQuerySchema.shape,
  ...searchQuerySchema.shape,
  ...sortQuerySchema<keyof AppTransaction>(TRANSACTION_SORT_COLUMNS).shape,
  ...transactionQueryFiltersSchema.shape,
})

export const transactionSummaryQuerySchema = z.object({
  ...searchQuerySchema.shape,
  ...transactionQueryFiltersSchema.shape,
})

export type TransactionsQuery = z.infer<typeof transactionsQuerySchema>
export type TransactionSummaryQuery = z.infer<
  typeof transactionSummaryQuerySchema
>
