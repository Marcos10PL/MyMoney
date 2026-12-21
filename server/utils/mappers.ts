export const mapAssetToDTO = (
  asset: AppAsset,
  costBasis: number,
  sparkline: number[]
): Asset => {
  const currentValue = assetValue(asset, costBasis)
  const profit = costBasis > 0 ? currentValue - costBasis : 0
  const profitPercent = percentOf(profit, costBasis)

  return {
    id: asset.id,
    name: asset.name,
    type: asset.type,
    currency: asset.currency,
    description: asset.description,
    createdAt: asset.createdAt.toISOString(),
    updatedAt: asset.updatedAt.toISOString(),
    currentValue,
    costBasis,
    profit,
    profitPercent,
    sparkline,
  }
}

export const mapPortfolioToDTO = (
  portfolio: AppPortfolio
): Pick<
  Portfolio,
  'id' | 'name' | 'description' | 'createdAt' | 'updatedAt'
> => ({
  id: portfolio.id,
  name: portfolio.name,
  description: portfolio.description,
  createdAt: portfolio.createdAt.toISOString(),
  updatedAt: portfolio.updatedAt.toISOString(),
})

export const mapAccountToDTO = (
  account: AppAccount,
  bank: AppBank | null,
  {
    balance = 0,
    usageCount = 0,
    opening = null,
  }: Partial<Pick<Account, 'balance' | 'usageCount' | 'opening'>> = {}
): Account => {
  return {
    id: account.id,
    bank: bank
      ? {
          id: bank.id,
          name: bank.name,
        }
      : null,
    name: account.name,
    description: account.description,
    type: account.type,
    endDate: account.endDate ? utcDay(account.endDate) : null,
    isActive: account.isActive,
    balance,
    usageCount,
    opening,
  }
}

export const mapCategoryToDTO = (
  category: AppCategory,
  usage: CategoryUsage = {
    usageCount: 0,
    transactionsCount: 0,
  }
): Category => {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    ...usage,
  }
}

export const mapBankToDTO = (bank: AppBank): Bank => {
  return {
    id: bank.id,
    name: bank.name,
  }
}

export const mapTransactionToDTO = (
  tx: AppTransaction,
  account: AppAccount | null,
  category: AppCategory | null,
  toAccount: AppAccount | null,
  transaction: AppTransaction | null,
  asset: AppAsset | null = null,
  accountBanks: { account?: AppBank | null; toAccount?: AppBank | null } = {}
): Transaction => {
  return {
    id: tx.id,
    type: tx.type,
    amount: tx.amount,
    description: tx.description,
    name: tx.name,
    counterparty: tx.counterparty,
    isOpening: tx.isOpening,

    date: utcDay(tx.date),
    updatedAt: tx.updatedAt.toISOString(),
    createdAt: tx.createdAt.toISOString(),

    account: account && {
      id: account.id,
      name: account.name,
      bankName: accountBanks.account?.name ?? null,
    },

    category: category
      ? {
          id: category.id,
          name: category.name,
        }
      : null,
    toAccount: toAccount
      ? {
          id: toAccount.id,
          name: toAccount.name,
          bankName: accountBanks.toAccount?.name ?? null,
        }
      : null,
    transaction: transaction
      ? {
          id: transaction.id,
          name: transaction.name,
        }
      : null,
    asset: asset
      ? {
          id: asset.id,
          name: asset.name,
        }
      : null,
  }
}
