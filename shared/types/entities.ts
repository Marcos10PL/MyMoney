import type { InferSelectModel } from 'drizzle-orm'
import type {
  accounts,
  assetSnapshots,
  assets,
  banks,
  categories,
  portfolioItems,
  portfolios,
  portfolioSections,
  transactions,
  users,
} from '../../server/db/schema'

export type AppUser = InferSelectModel<typeof users>
export type AppBank = InferSelectModel<typeof banks>
export type AppAccount = InferSelectModel<typeof accounts>
export type AppCategory = InferSelectModel<typeof categories>
export type AppTransaction = InferSelectModel<typeof transactions>
export type AppAsset = InferSelectModel<typeof assets>
export type AppPortfolio = InferSelectModel<typeof portfolios>
export type AppPortfolioSection = InferSelectModel<typeof portfolioSections>
export type AppPortfolioItem = InferSelectModel<typeof portfolioItems>
export type AppAssetSnapshot = InferSelectModel<typeof assetSnapshots>

export type AppUserRole = AppUser['role']

export type AppAccountType = AppAccount['type']
export type AppCategoryType = AppCategory['type']
export type AppTransactionType = AppTransaction['type']
export type AppAssetType = AppAsset['type']
export type AppAllocationMode = AppPortfolioItem['allocationMode']
