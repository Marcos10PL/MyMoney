import { and, eq, inArray, isNotNull } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { assetAccounts, assets, portfolioAssets } from '~~/server/db/schema'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { user } = getEventContext(event)
  const { id: portfolioId } = await getValidatedRouterParams(
    event,
    idParamSchema.parse
  )

  await requirePortfolio(portfolioId, user.id)

  const paRows = await db
    .select()
    .from(portfolioAssets)
    .leftJoin(assets, eq(portfolioAssets.assetId, assets.id))
    .where(eq(portfolioAssets.portfolioId, portfolioId))

  const assetIds = paRows.flatMap((r) => (r.assets ? [r.assets.id] : []))

  if (assetIds.length === 0) {
    return {
      success: true,
      message: 'No assets in portfolio',
      data: { snapshots: [], transactions: [] },
    } satisfies APIResponse<AssetPerformanceData>
  }

  const [assetAccountLinks, accountBalances, costBasisByAsset] =
    await Promise.all([
      db
        .select()
        .from(assetAccounts)
        .where(inArray(assetAccounts.assetId, assetIds)),
      computeAccountBalances(user.id),
      getAssetsCostBasis(assetIds, user.id),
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
    currentValueByAsset.set(asset.id, manual > 0 ? manual : accountsSum)
  }

  const allExplicitAllocs = await db
    .select({
      assetId: portfolioAssets.assetId,
      allocatedAmount: portfolioAssets.allocatedAmount,
      allocationMode: portfolioAssets.allocationMode,
    })
    .from(portfolioAssets)
    .where(
      and(
        inArray(portfolioAssets.assetId, assetIds),
        isNotNull(portfolioAssets.allocatedAmount)
      )
    )

  const { byValue: totalExplicitByAsset, byCost: totalExplicitByAssetCost } =
    sumExplicitAllocations(
      allExplicitAllocs,
      costBasisByAsset,
      currentValueByAsset
    )

  const proportions = portfolioProportions(
    paRows.flatMap((r) => (r.assets ? [r.portfolio_assets] : [])),
    {
      currentValueByAsset,
      costBasisByAsset,
      explicitByValue: totalExplicitByAsset,
      explicitByCost: totalExplicitByAssetCost,
    }
  )

  const sources = await loadPerformanceSources(assetIds, user.id)
  const data = buildPortfolioPerformance(sources, proportions)

  return {
    success: true,
    message: 'Portfolio performance fetched successfully',
    data,
  } satisfies APIResponse<AssetPerformanceData>
})
