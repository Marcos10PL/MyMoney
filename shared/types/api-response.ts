export type AccountStats = {
  id: string
  name: string
  type: string
  bank: string | null
  balance: number
  incomeSum: number
  expenseSum: number
  isActive: boolean
  percentage: number | null
  durationEndDate: string | null
}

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
  netWorthHistory: { date: string; value: number }[]
  totals: {
    balance: number
    income: number
    expense: number
    owed: number
    totalInvestmentValue: number
    netWorth: number
  }
  accounts: AccountStats[]
  debtors: Debtor[]
  topExpenseCategories: CategoryStat[]
  topIncomeCategories: CategoryStat[]
}

export type StatsResponse = APIResponse<DashboardStats>
// ---- COMMON RESPONSE TYPE ----

export type APIResponse<T = unknown> = {
  message: string
} & (
  | {
      success: true
      data?: T
      pagination?: {
        page: number
        limit: number
        total: number
        totalPages: number
      }
    }
  | { success: false; data?: never; pagination?: never }
)
