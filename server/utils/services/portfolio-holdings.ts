import { eq } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  accounts,
  assets,
  banks,
  portfolioItems,
  portfolios,
  portfolioSections,
} from '~~/server/db/schema'

// an item taking "the whole" gets what other portfolios leave: priced together

export const assetValue = (asset: Pick<AppAsset, 'value'>, cost: number) =>
  asset.value != null ? toNum(asset.value) : cost

type Holding = {
  key: string
  ref: PortfolioHolding
  value: number
  // an account has no purchase price: its cost is its balance (no gain)
  cost: number
}

export const holdingKey = (
  item: Pick<AppPortfolioItem, 'assetId' | 'accountId'>
) => (item.assetId ? `asset:${item.assetId}` : `account:${item.accountId}`)

export const loadHoldings = async (user: UserScope) => {
  const [userAssets, userAccounts, balances, costs] = await Promise.all([
    db.select().from(assets).where(user.own(assets)),
    db
      .select({ account: accounts, bankName: banks.name })
      .from(accounts)
      .leftJoin(banks, eq(accounts.bankId, banks.id))
      .where(user.own(accounts)),
    computeAccountBalances(user),
    getAssetsCostBasis(user),
  ])

  const holdings = new Map<string, Holding>()
  for (const a of userAssets) {
    const cost = costs.get(a.id) ?? 0
    const key = holdingKey({ assetId: a.id, accountId: null })
    holdings.set(key, {
      key,
      ref: { kind: HOLDING_KINDS.ASSET, id: a.id, name: a.name, type: a.type },
      value: assetValue(a, cost),
      cost,
    })
  }
  for (const { account: a, bankName } of userAccounts) {
    const balance = balances[a.id] ?? 0
    const key = holdingKey({ assetId: null, accountId: a.id })
    holdings.set(key, {
      key,
      ref: {
        kind: HOLDING_KINDS.ACCOUNT,
        id: a.id,
        name: a.name,
        type: a.type,
        bankName: bankName ?? null,
      },
      value: balance,
      cost: balance,
    })
  }
  return holdings
}

export const loadPortfolioItems = (user: UserScope) =>
  db
    .select({ item: portfolioItems, section: portfolioSections })
    .from(portfolioItems)
    .innerJoin(
      portfolioSections,
      eq(portfolioItems.sectionId, portfolioSections.id)
    )
    .innerJoin(portfolios, eq(portfolioSections.portfolioId, portfolios.id))
    .where(user.own(portfolios))
    .orderBy(portfolioItems.createdAt, portfolioItems.id)

type ItemRow = Awaited<ReturnType<typeof loadPortfolioItems>>[number]['item']

export const toValueEquivalent = (
  rawAmount: number,
  allocationMode: AppAllocationMode,
  costBasis: number,
  currentValue: number
): number => {
  if (allocationMode !== ALLOCATION_MODES.COST) return rawAmount
  return costBasis > 0 ? (rawAmount / costBasis) * currentValue : rawAmount
}

const toCostEquivalent = (
  rawAmount: number,
  allocationMode: AppAllocationMode,
  costBasis: number,
  currentValue: number
): number => {
  if (allocationMode === ALLOCATION_MODES.COST) return rawAmount
  return currentValue > 0 ? (rawAmount / currentValue) * costBasis : rawAmount
}

const resolveRemainingValue = (
  allocationMode: AppAllocationMode,
  costBasis: number,
  currentValue: number,
  explicitValue: number,
  explicitCost: number
): number => {
  if (allocationMode === ALLOCATION_MODES.COST) {
    return toValueEquivalent(
      Math.max(0, costBasis - explicitCost),
      ALLOCATION_MODES.COST,
      costBasis,
      currentValue
    )
  }
  return Math.max(0, currentValue - explicitValue)
}

export const explicitParts = (
  items: ItemRow[],
  holdings: Map<string, Holding>
) => {
  const byValue = new Map<string, number>()
  const byCost = new Map<string, number>()
  for (const item of items) {
    if (item.allocatedAmount == null) continue
    const h = holdings.get(holdingKey(item))
    if (!h) continue
    const raw = toNum(item.allocatedAmount)
    const args = [raw, item.allocationMode, h.cost, h.value] as const
    byValue.set(h.key, (byValue.get(h.key) ?? 0) + toValueEquivalent(...args))
    byCost.set(h.key, (byCost.get(h.key) ?? 0) + toCostEquivalent(...args))
  }
  return { byValue, byCost }
}

export const portfolioItemValue = (
  item: ItemRow,
  h: Holding,
  parts: ReturnType<typeof explicitParts>
) =>
  item.allocatedAmount != null
    ? toValueEquivalent(
        toNum(item.allocatedAmount),
        item.allocationMode,
        h.cost,
        h.value
      )
    : resolveRemainingValue(
        item.allocationMode,
        h.cost,
        h.value,
        parts.byValue.get(h.key) ?? 0,
        parts.byCost.get(h.key) ?? 0
      )
