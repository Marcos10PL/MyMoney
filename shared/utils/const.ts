export const VALIDATION = {
  LOGIN_MIN_LENGTH: 3,
  LOGIN_MAX_LENGTH: 255,
  PASSWORD_MIN_LENGTH: 8,

  ACCOUNT_NAME_MIN_LENGTH: 3,
  ACCOUNT_NAME_MAX_LENGTH: 255,
  ACCOUNT_DESCRIPTION_MAX_LENGTH: 2500,
  ACCOUNT_DESCRIPTION_MIN_LENGTH: 3,

  BANK_NAME_MIN_LENGTH: 3,
  BANK_NAME_MAX_LENGTH: 255,

  TRANSACTION_NAME_MIN_LENGTH: 3,
  TRANSACTION_NAME_MAX_LENGTH: 255,
  TRANSACTION_DESCRIPTION_MIN_LENGTH: 3,
  TRANSACTION_DESCRIPTION_MAX_LENGTH: 500,
  TRANSACTION_COUNTERPARTY_MIN_LENGTH: 3,
  TRANSACTION_COUNTERPARTY_MAX_LENGTH: 255,
  TRANSACTION_AMOUNT_MAX: 9999999999.99,

  CATEGORY_NAME_MIN_LENGTH: 2,
  CATEGORY_NAME_MAX_LENGTH: 100,

  ASSET_NAME_MIN: 2,
  ASSET_NAME_MAX: 255,
  ASSET_DESCRIPTION_MAX: 1000,

  PORTFOLIO_NAME_MIN: 2,
  PORTFOLIO_NAME_MAX: 255,
  PORTFOLIO_DESCRIPTION_MAX: 1000,
} as const

// default and the only currency for now
export const DEFAULT_CURRENCY = 'PLN'

export const ACCOUNT_TYPES = {
  BANK: 'bank',
  INVESTMENT: 'investment',
  CASH: 'cash',
  OTHER: 'other',
} as const satisfies Record<string, AppAccountType>

export const TRANSACTION_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
  TRANSFER: 'transfer',
  LOAN_GIVEN: 'loan_given',
  LOAN_RETURNED: 'loan_returned',
  INVESTMENT_BUY: 'investment_buy',
  INVESTMENT_SELL: 'investment_sell',
} as const satisfies Record<string, AppTransactionType>

export const TRANSACTION_SORT_COLUMNS = [
  'name',
  'amount',
  'date',
  'createdAt',
  'updatedAt',
] as const satisfies (keyof AppTransaction)[]
export type TransactionsSortableColumns =
  (typeof TRANSACTION_SORT_COLUMNS)[number]

export const CATEGORY_TYPES = {
  INCOME: 'income',
  EXPENSE: 'expense',
} as const satisfies Record<string, AppCategoryType>

export const ASSET_TYPES = {
  TREASURY_BONDS: 'treasury_bonds',
  CORPORATE_BONDS: 'corporate_bonds',
  ETF: 'etf',
  FUNDS: 'funds',
  STOCKS: 'stocks',
  COMMODITIES: 'commodities',
  CRYPTO: 'crypto',
  REAL_ESTATE: 'real_estate',
  OTHER: 'other',
} as const satisfies Record<string, AppAssetType>

export const HOLDING_KINDS = {
  ASSET: 'asset',
  ACCOUNT: 'account',
} as const
export type HoldingKind = (typeof HOLDING_KINDS)[keyof typeof HOLDING_KINDS]

export const ALLOCATION_MODES = {
  VALUE: 'value',
  COST: 'cost',
} as const satisfies Record<string, AppAllocationMode>
