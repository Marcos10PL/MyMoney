export type Bank = Pick<AppBank, 'id' | 'name'>

export type Account = Omit<
  AppAccount,
  'userId' | 'bankId' | 'createdAt' | 'updatedAt'
> & {
  bank: Bank | null
  balance: number
}

export type Transaction = Omit<
  AppTransaction,
  | 'userId'
  | 'accountId'
  | 'categoryId'
  | 'toAccountId'
  | 'transactionId'
  | 'assetId'
> & {
  account: Pick<AppAccount, 'id' | 'name'>
  category: Pick<AppCategory, 'id' | 'name'> | null
  toAccount: Pick<AppAccount, 'id' | 'name'> | null
  transaction: Pick<AppTransaction, 'id' | 'name'> | null
  asset: Pick<AppAsset, 'id' | 'name'> | null
}

export type Category = Omit<
  AppCategory,
  'userId' | 'createdAt' | 'updatedAt' | 'parentId'
>

export type Asset = Omit<AppAsset, 'userId' | 'value'> & {
  accounts: { id: string; name: string; bankName: string | null }[]
  currentValue: number
  costBasis: number
  profit: number
  profitPercent: number | null
}

export type PortfolioAssetEntry = Pick<
  AppPortfolioAsset,
  | 'id'
  | 'allocatedAmount'
  | 'allocationMode'
  | 'targetPercent'
  | 'maxDeviation'
  | 'gainWeight'
> & {
  asset: Pick<AppAsset, 'id' | 'name' | 'type'>
  effectiveValue: number
  costBasis: number
  gain: number
  gainPercent: number | null
  actualPercent: number
  drift: number | null
  isDrifting: boolean
  overAllocatedBy: number | null
}

export type Portfolio = Omit<AppPortfolio, 'userId'> & {
  assets: PortfolioAssetEntry[]
  totalValue: number
  totalCostBasis: number
  totalGain: number
}

export type PortfolioListItem = Portfolio & { sparkline: number[] }

export type AssetSnapshot = Omit<AppAssetSnapshot, 'assetId' | 'value'> & {
  value: number
  vsPrev: number | null
  vsPrevPercent: number | null
  vsFirst: number | null
  vsFirstPercent: number | null
}

export type AssetPurchase = Pick<
  AppTransaction,
  'id' | 'name' | 'type' | 'amount' | 'quantity' | 'date' | 'description'
> & {
  account: Pick<AppAccount, 'id' | 'name'>
}

export type AssetYearlyPerf = {
  year: number
  startValue: number | null
  endValue: number | null
  netInvested: number
  gain: number | null
  returnPercent: number | null
}

export type AssetPerformanceData = {
  snapshots: { date: string; value: number }[]
  transactions: { date: string; type: string; amount: number }[]
}
