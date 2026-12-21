import type { z } from 'zod'
import type { userPreferencesSchema } from '#shared/schemas'

export type Bank = Pick<AppBank, 'id' | 'name'>

// a day is 'YYYY-MM-DD', a moment an ISO timestamp

export type Account = Omit<
  AppAccount,
  'userId' | 'bankId' | 'createdAt' | 'updatedAt' | 'endDate'
> & {
  endDate: string | null
  bank: Bank | null
  balance: number
  usageCount: number
  // the starting balance, booked as an adjustment on that day
  opening: { amount: number; date: string } | null
}

export type AccountTransferImpact = { id: string; name: string; change: number }

// bankName: null without a bank, or where it isn't loaded
export type TransactionAccount = Pick<AppAccount, 'id' | 'name'> & {
  bankName: string | null
}

export type Transaction = Omit<
  AppTransaction,
  | 'userId'
  | 'accountId'
  | 'categoryId'
  | 'toAccountId'
  | 'transactionId'
  | 'assetId'
  | 'date'
  | 'createdAt'
  | 'updatedAt'
> & {
  date: string
  createdAt: string
  updatedAt: string
  account: TransactionAccount | null
  category: Pick<AppCategory, 'id' | 'name'> | null
  toAccount: TransactionAccount | null
  transaction: Pick<AppTransaction, 'id' | 'name'> | null
  asset: Pick<AppAsset, 'id' | 'name'> | null
}

// page: the one served (the last one for a page past the end)
export type TransactionsPage = {
  data: Transaction[]
  pagination: { page: number; limit: number; total: number; totalPages: number }
}

export type TransactionsSummary = {
  sums: { incomeSum: number; expenseSum: number }
  categories: {
    id: string
    name: string
    type: AppCategoryType
    total: number
    count: number
  }[]
}

export type Category = Omit<
  AppCategory,
  'userId' | 'createdAt' | 'updatedAt'
> & {
  // transactions in the last 90 days
  usageCount: number
  transactionsCount: number
}

export type Asset = Omit<
  AppAsset,
  'userId' | 'value' | 'createdAt' | 'updatedAt'
> & {
  createdAt: string
  updatedAt: string
  currentValue: number
  costBasis: number
  profit: number
  profitPercent: number | null
  sparkline: number[]
}

export type PortfolioHolding =
  | {
      kind: typeof HOLDING_KINDS.ASSET
      id: string
      name: string
      type: AppAssetType
    }
  | {
      kind: typeof HOLDING_KINDS.ACCOUNT
      id: string
      name: string
      type: AppAccountType
      bankName: string | null
    }

export type PortfolioItem = {
  id: string
  holding: PortfolioHolding
  // null: the whole of it (what other portfolios leave)
  allocatedAmount: number | null
  allocationMode: AppAllocationMode
  gainWeight: number | null
  value: number
  costBasis: number
  gain: number
  gainPercent: number | null
  // the parts of this holding across portfolios add up to more than it has
  overAllocatedBy: number | null
}

export type PortfolioSection = {
  id: string
  // null: one thing on its own, shown as that thing (sectionName)
  name: string | null
  position: number
  targetPercent: number | null
  maxDeviation: number | null
  items: PortfolioItem[]
  value: number
  costBasis: number
  gain: number
  gainPercent: number | null
  actualPercent: number
  drift: number | null
  isDrifting: boolean
}

export type Portfolio = Omit<
  AppPortfolio,
  'userId' | 'createdAt' | 'updatedAt'
> & {
  createdAt: string
  updatedAt: string
  sections: PortfolioSection[]
  totalValue: number
  totalCostBasis: number
  totalGain: number
}

export type PortfolioListItem = Portfolio & {
  sparkline: number[]
}

export type AssetSnapshot = Omit<AppAssetSnapshot, 'assetId' | 'value'> & {
  value: number
}

export type AssetPurchase = Pick<
  AppTransaction,
  'id' | 'name' | 'type' | 'amount' | 'description'
> & {
  date: string
  account: TransactionAccount | null
}

export type AssetYearlyPerf = {
  year: number
  startValue: number | null
  endValue: number | null
  netInvested: number
  gain: number | null
  returnPercent: number | null
}

export type ValuePoint = { date: string; value: number }
export type Trade = { date: string; type: AppTransactionType; amount: number }

export type PortfolioPerformance = {
  snapshots: ValuePoint[]
  transactions: Trade[]
}

export type AccountStats = {
  id: string
  name: string
  type: AppAccountType
  bank: string | null
  balance: number
  incomeSum: number
  expenseSum: number
  isActive: boolean
  endDate: string | null
}

export type UnpaidLoan = Pick<
  AppTransaction,
  'id' | 'name' | 'amount' | 'counterparty'
> & { remainingAmount: number }

export type Debtor = {
  counterparty: string
  amountToPay: number
  loansCount: number
}

export type CategoryStat = {
  categoryId: string | null
  name: string
  total: number
  percent: number
}

export type DashboardStats = {
  netWorthHistory: ValuePoint[]
  totals: {
    balance: number
    income: number
    expense: number
    owed: number
    totalInvestmentValue: number
    netWorth: number
  }
  accounts: AccountStats[]
  investments: {
    count: number
    byType: { type: AppAssetType; value: number }[]
    costBasis: number
    gain: number
  }
  debtors: Debtor[]
  topExpenseCategories: CategoryStat[]
  topIncomeCategories: CategoryStat[]
}

export type MonthlyFlow = {
  month: string
  income: number
  expense: number
}

export type SearchResults = {
  accounts: TransactionAccount[]
  assets: Pick<AppAsset, 'id' | 'name' | 'type'>[]
  portfolios: Pick<AppPortfolio, 'id' | 'name'>[]
  categories: Pick<AppCategory, 'id' | 'name' | 'type'>[]
  transactions: Transaction[]
  transactionsTotal: number
}

export type UserPreferences = z.output<typeof userPreferencesSchema>

export type MonthlyCategory = {
  month: string
  id: string
  name: string
  type: AppCategoryType
  total: number
}

export type MonthlyAnalysis = {
  months: MonthlyFlow[]
  categories: MonthlyCategory[]
  // adjustments: the reconciles within the change
  wealth: { month: string; change: number; adjustments: number }[]
}

export type AnalysisMonth = MonthlyFlow & {
  saldo: number
  wealth: number
  adjustments: number
  rate: number | null
  current: boolean
  from: string
  to: string
}

export type AnalysisAverages = {
  income: number
  expense: number
  saldo: number
  wealth: number
  adjustments: number
  rate: number | null
}

export type Period = { from?: string; to?: string }

export type ListFilters = {
  types: AppTransactionType[]
  categoryIds: string[]
  accountIds: string[]
}
