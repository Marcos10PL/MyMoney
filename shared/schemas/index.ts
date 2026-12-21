import { z } from 'zod'
import {
  ACCOUNT_TYPES,
  ALLOCATION_MODES,
  ASSET_TYPES,
  CATEGORY_TYPES,
  DEFAULT_CURRENCY,
  TRANSACTION_TYPES,
  VALIDATION,
} from '#shared/utils/const'
import {
  dayField,
  decimalField,
  idField,
  issue,
  loginField,
  optionalTextField,
  passwordField,
  textField,
  type ValidationKey,
} from './fields'
import { oneOf } from '#shared/utils/lists'

export const loginSchema = z.object({
  login: loginField,
  password: passwordField,
})

export const bankSchema = z.object({
  name: textField(
    VALIDATION.BANK_NAME_MIN_LENGTH,
    VALIDATION.BANK_NAME_MAX_LENGTH
  ),
})

export const categorySchema = z.object({
  name: textField(
    VALIDATION.CATEGORY_NAME_MIN_LENGTH,
    VALIDATION.CATEGORY_NAME_MAX_LENGTH
  ),
  type: z.enum(CATEGORY_TYPES),
})

export const accountSchema = z.object({
  bankId: idField.nullish(),
  name: textField(
    VALIDATION.ACCOUNT_NAME_MIN_LENGTH,
    VALIDATION.ACCOUNT_NAME_MAX_LENGTH
  ),
  description: optionalTextField(
    VALIDATION.ACCOUNT_DESCRIPTION_MIN_LENGTH,
    VALIDATION.ACCOUNT_DESCRIPTION_MAX_LENGTH
  ),
  type: z.enum(ACCOUNT_TYPES).default(ACCOUNT_TYPES.BANK),
  isActive: z.boolean().default(true),
  endDate: z.iso
    .date()
    .nullish()
    .or(z.literal(''))
    .transform((v) => v || null),
})

export const transactionShape = {
  name: textField(
    VALIDATION.TRANSACTION_NAME_MIN_LENGTH,
    VALIDATION.TRANSACTION_NAME_MAX_LENGTH
  ),
  accountId: idField,
  categoryId: idField.nullish(),
  toAccountId: idField.nullish(),
  transactionId: idField.nullish(),
  counterparty: optionalTextField(
    VALIDATION.TRANSACTION_COUNTERPARTY_MIN_LENGTH,
    VALIDATION.TRANSACTION_COUNTERPARTY_MAX_LENGTH
  ),
  type: z.enum(TRANSACTION_TYPES),
  amount: decimalField(0.01, VALIDATION.TRANSACTION_AMOUNT_MAX),
  description: optionalTextField(
    VALIDATION.TRANSACTION_DESCRIPTION_MIN_LENGTH,
    VALIDATION.TRANSACTION_DESCRIPTION_MAX_LENGTH
  ),
  date: dayField,
  assetId: idField.nullish(),
  marketValue: decimalField(0, VALIDATION.TRANSACTION_AMOUNT_MAX).nullish(),
}

const { INCOME, EXPENSE, TRANSFER, LOAN_GIVEN, LOAN_RETURNED } =
  TRANSACTION_TYPES
const INVESTMENT = [
  TRANSACTION_TYPES.INVESTMENT_BUY,
  TRANSACTION_TYPES.INVESTMENT_SELL,
]
const CATEGORIZED = [INCOME, EXPENSE]
const LOANS = [LOAN_GIVEN, LOAN_RETURNED]

export const transactionSchema = z
  .object(transactionShape)
  .superRefine((d, ctx) => {
    const require = (missing: boolean, path: string, key: ValidationKey) => {
      if (missing) ctx.addIssue({ code: 'custom', path: [path], ...issue(key) })
    }
    // without one an income/expense would drop out of every statistic
    require(oneOf(CATEGORIZED, d.type) &&
      !d.categoryId, 'categoryId', 'categoryRequired')
    require(d.type === TRANSFER &&
      !d.toAccountId, 'toAccountId', 'transferTargetRequired')
    require(d.type === TRANSFER &&
      !!d.toAccountId &&
      d.toAccountId === d.accountId, 'toAccountId', 'transferSameAccount')
    require(oneOf(LOANS, d.type) &&
      !d.counterparty, 'counterparty', 'counterpartyRequired')
    require(d.type === LOAN_RETURNED &&
      !d.transactionId, 'transactionId', 'loanRequired')
    require(oneOf(INVESTMENT, d.type) && !d.assetId, 'assetId', 'assetRequired')
  })
  .transform((d) => ({
    ...d,
    categoryId: oneOf(CATEGORIZED, d.type) ? (d.categoryId ?? null) : null,
    toAccountId: d.type === TRANSFER ? (d.toAccountId ?? null) : null,
    assetId: oneOf(INVESTMENT, d.type) ? (d.assetId ?? null) : null,
  }))

// no value: it comes from what was paid, then from the valuations
export const assetSchema = z.object({
  name: textField(VALIDATION.ASSET_NAME_MIN, VALIDATION.ASSET_NAME_MAX),
  type: z.enum(ASSET_TYPES),
  currency: z.string().trim().length(3).default(DEFAULT_CURRENCY),
  description: optionalTextField(1, VALIDATION.ASSET_DESCRIPTION_MAX),
})

// 0: sold off, worth nothing now
export const assetSnapshotSchema = z.object({
  value: decimalField(0, VALIDATION.TRANSACTION_AMOUNT_MAX),
  date: dayField.optional(),
})

export const portfolioSchema = z.object({
  name: textField(VALIDATION.PORTFOLIO_NAME_MIN, VALIDATION.PORTFOLIO_NAME_MAX),
  description: optionalTextField(1, VALIDATION.PORTFOLIO_DESCRIPTION_MAX),
})

const percentField = decimalField(0, 100).nullable().default(null)

export const portfolioSectionSchema = z.object({
  name: textField(VALIDATION.PORTFOLIO_NAME_MIN, VALIDATION.PORTFOLIO_NAME_MAX),
  targetPercent: percentField,
  maxDeviation: percentField,
})

const portfolioItemShape = {
  allocatedAmount: decimalField().nullable().default(null),
  allocationMode: z.enum(ALLOCATION_MODES).default(ALLOCATION_MODES.VALUE),
  gainWeight: percentField,
  sectionId: idField.nullable().default(null),
  targetPercent: percentField,
  maxDeviation: percentField,
}

// an account has no cost or gain: split by value, no gain weight
export const addPortfolioItemSchema = z
  .object({
    assetId: idField.nullable().default(null),
    accountId: idField.nullable().default(null),
    ...portfolioItemShape,
  })
  .refine(
    (d) => (d.assetId === null) !== (d.accountId === null),
    issue('holdingRequired')
  )
  .transform((d) =>
    d.accountId
      ? { ...d, allocationMode: ALLOCATION_MODES.VALUE, gainWeight: null }
      : d
  )

export const updatePortfolioItemSchema = z.object(portfolioItemShape)

// strict: a typo or a stale client can't store junk
export const userPreferencesSchema = z
  .object({
    theme: z.enum(['light', 'dark', 'system']),
    hideAmounts: z.boolean(),
    accountsGroupByType: z.boolean(),
    accountsShowInactive: z.boolean(),
    categoriesCollapsed: z.array(z.enum(CATEGORY_TYPES)),
  })
  .partial()
  .strict()

export type LoginBody = z.output<typeof loginSchema>
export type BankBody = z.output<typeof bankSchema>
export type CategoryBody = z.output<typeof categorySchema>
export type AccountBody = z.output<typeof accountSchema>
export type TransactionBody = z.output<typeof transactionSchema>
export type AssetBody = z.output<typeof assetSchema>
export type AssetSnapshotBody = z.output<typeof assetSnapshotSchema>
export type PortfolioBody = z.output<typeof portfolioSchema>
export type PortfolioSectionBody = z.output<typeof portfolioSectionSchema>
export type AddPortfolioItemBody = z.output<typeof addPortfolioItemSchema>
export type UpdatePortfolioItemBody = z.output<typeof updatePortfolioItemSchema>
