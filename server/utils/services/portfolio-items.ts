import { and, eq, inArray, isNull, notExists } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  portfolioItems,
  portfolios,
  portfolioSections,
} from '~~/server/db/schema'
import type {
  AddPortfolioItemBody,
  UpdatePortfolioItemBody,
} from '#shared/schemas'

const checkPortfolioItem = async (
  user: UserScope,
  portfolioId: string,
  item: {
    assetId: string | null
    accountId: string | null
    allocatedAmount: number | null
    allocationMode: AppAllocationMode
    gainWeight: number | null
  },
  excludeItemId?: string
) => {
  const [rows, holdings] = await Promise.all([
    loadPortfolioItems(user),
    loadHoldings(user),
  ])
  const key = holdingKey(item)
  const h = holdings.get(key)
  if (!h)
    throw apiError(
      404,
      item.assetId ? ERROR_CODES.ASSET_NOT_FOUND : ERROR_CODES.ACCOUNT_NOT_FOUND
    )

  const others = rows.filter(
    (r) => r.item.id !== excludeItemId && holdingKey(r.item) === key
  )
  if (others.some((r) => r.section.portfolioId === portfolioId))
    throw apiError(409, ERROR_CODES.ITEM_ALREADY_IN_PORTFOLIO)

  if (item.allocatedAmount == null) {
    if (others.some((r) => r.item.allocatedAmount == null))
      throw apiError(422, ERROR_CODES.ITEM_WHOLE_TAKEN)
  } else {
    const parts = explicitParts(
      others.map((r) => r.item),
      holdings
    )
    const own = toValueEquivalent(
      item.allocatedAmount,
      item.allocationMode,
      h.cost,
      h.value
    )
    if ((parts.byValue.get(key) ?? 0) + own > h.value + 0.005)
      throw apiError(422, ERROR_CODES.ITEM_EXCEEDS_HOLDING)
  }

  if (item.gainWeight != null) {
    const used = sumBy(others, (r) => toNum(r.item.gainWeight))
    if (used + item.gainWeight > 100.005)
      throw apiError(422, ERROR_CODES.ITEM_GAIN_WEIGHT_EXCEEDED)
  }
}

const requireItem = async (
  user: UserScope,
  portfolioId: string,
  itemId: string
) => {
  const [row] = await db
    .select({ item: portfolioItems, section: portfolioSections })
    .from(portfolioItems)
    .innerJoin(
      portfolioSections,
      eq(portfolioSections.id, portfolioItems.sectionId)
    )
    .innerJoin(portfolios, eq(portfolioSections.portfolioId, portfolios.id))
    .where(
      and(user.one(portfolios, portfolioId), eq(portfolioItems.id, itemId))
    )
  if (!row) throw apiError(404, ERROR_CODES.ITEM_NOT_FOUND)
  return row
}

type Placement = {
  sectionId: string | null
  targetPercent: number | null
  maxDeviation: number | null
}

const placeItem = async (
  tx: Executor,
  portfolioId: string,
  placement: Placement,
  current?: AppPortfolioSection
) => {
  const target = {
    targetPercent: toDecimal(placement.targetPercent),
    maxDeviation: toDecimal(placement.maxDeviation),
  }
  if (placement.sectionId === null) {
    if (current && current.name === null) {
      await tx
        .update(portfolioSections)
        .set(target)
        .where(eq(portfolioSections.id, current.id))
      return current.id
    }
    const [created] = await tx
      .insert(portfolioSections)
      .values({
        portfolioId,
        name: null,
        position: await nextSectionPosition(portfolioId, tx),
        ...target,
      })
      .returning({ id: portfolioSections.id })
    return created!.id
  }

  const [group] = await tx
    .select()
    .from(portfolioSections)
    .where(
      and(
        eq(portfolioSections.id, placement.sectionId),
        eq(portfolioSections.portfolioId, portfolioId)
      )
    )
  if (!group) throw apiError(404, ERROR_CODES.SECTION_NOT_FOUND)
  if (group.name === null) throw apiError(422, ERROR_CODES.SECTION_NOT_GROUP)
  return group.id
}

const dropLooseSection = async (tx: Executor, section: AppPortfolioSection) => {
  if (section.name !== null) return
  const [left] = await tx
    .select({ id: portfolioItems.id })
    .from(portfolioItems)
    .where(eq(portfolioItems.sectionId, section.id))
    .limit(1)
  if (!left)
    await tx
      .delete(portfolioSections)
      .where(eq(portfolioSections.id, section.id))
}

// a loose section left empty by a deleted holding goes too
export const dropEmptyLooseSections = (user: UserScope, tx: Executor) =>
  tx
    .delete(portfolioSections)
    .where(
      and(
        isNull(portfolioSections.name),
        inArray(
          portfolioSections.portfolioId,
          tx
            .select({ id: portfolios.id })
            .from(portfolios)
            .where(user.own(portfolios))
        ),
        notExists(
          tx
            .select({ id: portfolioItems.id })
            .from(portfolioItems)
            .where(eq(portfolioItems.sectionId, portfolioSections.id))
        )
      )
    )

const itemFields = (body: UpdatePortfolioItemBody) => ({
  allocatedAmount: toDecimal(body.allocatedAmount),
  allocationMode: body.allocationMode,
  gainWeight: toDecimal(body.gainWeight),
})

export const addItem = async (
  user: UserScope,
  portfolioId: string,
  body: AddPortfolioItemBody
) => {
  await Promise.all([
    requirePortfolio(user, portfolioId),
    checkPortfolioItem(user, portfolioId, body),
  ])
  await db.transaction(async (tx) => {
    await requireBelowLimit(user, 'itemsPerPortfolio', {
      scopeId: portfolioId,
      executor: tx,
    })
    const sectionId = await placeItem(tx, portfolioId, body)
    await tx.insert(portfolioItems).values({
      sectionId,
      assetId: body.assetId,
      accountId: body.accountId,
      ...itemFields(body),
    })
  })
}

export const updateItem = async (
  user: UserScope,
  portfolioId: string,
  itemId: string,
  parsed: UpdatePortfolioItemBody
) => {
  const { item, section } = await requireItem(user, portfolioId, itemId)
  const body = item.accountId
    ? { ...parsed, allocationMode: ALLOCATION_MODES.VALUE, gainWeight: null }
    : parsed

  await checkPortfolioItem(
    user,
    portfolioId,
    { assetId: item.assetId, accountId: item.accountId, ...body },
    itemId
  )

  await db.transaction(async (tx) => {
    const sectionId = await placeItem(tx, portfolioId, body, section)
    await tx
      .update(portfolioItems)
      .set({ sectionId, ...itemFields(body) })
      .where(eq(portfolioItems.id, itemId))
    if (sectionId !== section.id) await dropLooseSection(tx, section)
  })
}

export const removeItem = async (
  user: UserScope,
  portfolioId: string,
  itemId: string
) => {
  const { section } = await requireItem(user, portfolioId, itemId)
  await db.transaction(async (tx) => {
    await tx.delete(portfolioItems).where(eq(portfolioItems.id, itemId))
    await dropLooseSection(tx, section)
  })
}
