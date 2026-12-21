import { and, desc, eq, inArray, isNotNull, isNull, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { accounts, assets, banks, transactions } from '~~/server/db/schema'
import type { AssetBody } from '#shared/schemas'

const tradesOf = (user: UserScope, assetId: string) =>
  user.own(
    transactions,
    eq(transactions.assetId, assetId),
    inArray(transactions.type, TRADE_TYPES)
  )

// snapshots have no user of their own: reach them only after this
export const requireAsset = async (
  user: UserScope,
  id: string,
  executor: Executor = db
): Promise<AppAsset> => {
  const [asset] = await executor
    .select()
    .from(assets)
    .where(user.one(assets, id))
    .limit(1)
  if (!asset) throw apiError(404, ERROR_CODES.ASSET_NOT_FOUND)
  return asset
}

export const getAssetsCostBasis = async (
  user: UserScope
): Promise<Map<string, number>> => {
  const costBasisByAsset = new Map<string, number>()
  const rows = await db
    .select({
      assetId: transactions.assetId,
      costBasis: sql<string>`COALESCE(SUM(CASE
        WHEN ${transactions.type} = ${TRANSACTION_TYPES.INVESTMENT_BUY} THEN ${transactions.amount}::numeric
        WHEN ${transactions.type} = ${TRANSACTION_TYPES.INVESTMENT_SELL} THEN -${transactions.amount}::numeric
        ELSE 0
      END), 0)`,
    })
    .from(transactions)
    .where(user.own(transactions, isNotNull(transactions.assetId)))
    .groupBy(transactions.assetId)

  for (const row of rows) {
    if (row.assetId) costBasisByAsset.set(row.assetId, toNum(row.costBasis))
  }
  return costBasisByAsset
}

export const listAssets = async (user: UserScope): Promise<Asset[]> => {
  const [userAssets, costBasisMap, sources] = await Promise.all([
    db.select().from(assets).where(user.own(assets)).orderBy(assets.createdAt),
    getAssetsCostBasis(user),
    loadPerformanceSources(user),
  ])
  const sparkline = (id: string) =>
    gainSeries(buildPortfolioPerformance(sources, new Map([[id, 1]])))

  return userAssets.map((asset) =>
    mapAssetToDTO(asset, costBasisMap.get(asset.id) ?? 0, sparkline(asset.id))
  )
}

const assetFields = (body: AssetBody) => ({
  name: body.name,
  type: body.type,
  currency: body.currency,
  description: body.description ?? null,
})

export const createAsset = async (user: UserScope, body: AssetBody) => {
  await requireBelowLimit(user, 'assets')
  await db.insert(assets).values({ userId: user.userId, ...assetFields(body) })
}

export const updateAsset = async (
  user: UserScope,
  id: string,
  body: AssetBody
) => {
  const [updated] = await db
    .update(assets)
    .set(assetFields(body))
    .where(user.one(assets, id))
    .returning({ id: assets.id })
  if (!updated) throw apiError(404, ERROR_CODES.ASSET_NOT_FOUND)
}

// its trades stay without an asset (balances kept) unless withTrades;
// a trade from outside the app moved no balance, so it always goes
export const deleteAsset = async (
  user: UserScope,
  id: string,
  withTrades: boolean
) => {
  await db.transaction(async (tx) => {
    await requireAsset(user, id, tx)
    const trades = withTrades
      ? tradesOf(user, id)
      : and(tradesOf(user, id), isNull(transactions.accountId))!
    const keep = await keepReconciles(user, tx, [], trades)
    await tx.delete(transactions).where(trades)
    await keep()
    await tx.delete(assets).where(user.one(assets, id))
    await dropEmptyLooseSections(user, tx)
  })
}

export const assetPurchases = async (
  user: UserScope,
  id: string
): Promise<AssetPurchase[]> => {
  await requireAsset(user, id)
  const rows = await db
    .select({ tx: transactions, account: accounts, bankName: banks.name })
    .from(transactions)
    .leftJoin(accounts, eq(transactions.accountId, accounts.id))
    .leftJoin(banks, eq(accounts.bankId, banks.id))
    .where(tradesOf(user, id))
    .orderBy(desc(transactions.date))

  return rows.map(({ tx, account, bankName }) => ({
    id: tx.id,
    name: tx.name,
    type: tx.type,
    amount: tx.amount,
    date: utcDay(tx.date),
    description: tx.description,
    account: account && { id: account.id, name: account.name, bankName },
  }))
}
