import { eq, inArray } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  assetAccounts,
  assets,
  portfolioAssets,
  portfolios,
} from '~~/server/db/schema'

export default defineEventHandler(async (event) => {
  const { user } = getEventContext(event)

  const userPortfolios = await db
    .select()
    .from(portfolios)
    .where(eq(portfolios.userId, user.id))
    .orderBy(portfolios.createdAt)

  if (userPortfolios.length === 0) {
    return {
      success: true,
      message: 'Portfolios fetched successfully',
      data: [],
    } satisfies APIResponse<PortfolioListItem[]>
  }

  const portfolioIds = userPortfolios.map((p) => p.id)

  const paRows = await db
    .select()
    .from(portfolioAssets)
    .leftJoin(assets, eq(portfolioAssets.assetId, assets.id))
    .where(inArray(portfolioAssets.portfolioId, portfolioIds))

  const assetIds = paRows.flatMap((r) => (r.assets ? [r.assets.id] : []))

  const [assetAccountLinks, accountBalances, costBasisByAsset, perfSources] =
    await Promise.all([
      assetIds.length > 0
        ? db
            .select()
            .from(assetAccounts)
            .where(inArray(assetAccounts.assetId, assetIds))
        : Promise.resolve([]),
      computeAccountBalances(user.id),
      getAssetsCostBasis(assetIds, user.id),
      loadPerformanceSources(assetIds, user.id),
    ])

  const linkedAccountIdsByAsset = new Map<string, string[]>()
  for (const link of assetAccountLinks) {
    const list = linkedAccountIdsByAsset.get(link.assetId) ?? []
    list.push(link.accountId)
    linkedAccountIdsByAsset.set(link.assetId, list)
  }

  const currentValueByAsset = new Map<string, number>()
  for (const { assets: asset } of paRows) {
    if (!asset || currentValueByAsset.has(asset.id)) continue
    const manual = parseFloat(asset.value) || 0
    const linkedIds = linkedAccountIdsByAsset.get(asset.id) ?? []
    const accountsSum = linkedIds.reduce(
      (sum, aid) => sum + (accountBalances[aid] ?? 0),
      0
    )
    const currentValue = manual > 0 ? manual : accountsSum
    currentValueByAsset.set(asset.id, currentValue)
  }

  const { byValue: explicitAllocByAsset, byCost: explicitAllocByAssetCost } =
    sumExplicitAllocations(
      paRows.map((r) => r.portfolio_assets),
      costBasisByAsset,
      currentValueByAsset
    )

  const overAllocationByAsset = new Map<string, number>()
  for (const [assetId, allocated] of explicitAllocByAsset) {
    const overage = allocated - (currentValueByAsset.get(assetId) ?? 0)
    if (overage > 0.005) overAllocationByAsset.set(assetId, overage)
  }

  const paByPortfolio = new Map<
    string,
    Array<{
      pa: AppPortfolioAsset
      asset: AppAsset
      currentValue: number
      remainingValue: number
      costBasis: number
      overAllocatedBy: number | null
    }>
  >()

  for (const { portfolio_assets: pa, assets: asset } of paRows) {
    if (!asset) continue

    const currentValue = currentValueByAsset.get(asset.id) ?? 0
    const costBasis = costBasisByAsset.get(asset.id) ?? 0

    const remainingValue = resolveRemainingValue(
      pa.allocationMode,
      costBasis,
      currentValue,
      explicitAllocByAsset.get(asset.id) ?? 0,
      explicitAllocByAssetCost.get(asset.id) ?? 0
    )

    const overAllocatedBy = overAllocationByAsset.get(asset.id) ?? null
    const list = paByPortfolio.get(pa.portfolioId) ?? []

    list.push({
      pa,
      asset,
      currentValue,
      remainingValue,
      costBasis,
      overAllocatedBy,
    })

    paByPortfolio.set(pa.portfolioId, list)
  }

  return {
    success: true,
    message: 'Portfolios fetched successfully',
    data: userPortfolios.map((portfolio) => {
      const entries = paByPortfolio.get(portfolio.id) ?? []
      const proportions = portfolioProportions(
        entries.map((e) => e.pa),
        {
          currentValueByAsset,
          costBasisByAsset,
          explicitByValue: explicitAllocByAsset,
          explicitByCost: explicitAllocByAssetCost,
        }
      )
      return {
        ...mapPortfolioToDTO(portfolio, entries),
        sparkline: gainSeries(
          buildPortfolioPerformance(perfSources, proportions)
        ),
      }
    }),
  } satisfies APIResponse<PortfolioListItem[]>
})
