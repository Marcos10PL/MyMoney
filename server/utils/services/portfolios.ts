import { and, asc, eq } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { portfolios, portfolioSections } from '~~/server/db/schema'
import type { PortfolioBody, PortfolioSectionBody } from '#shared/schemas'

const assetShares = (
  rows: Awaited<ReturnType<typeof loadPortfolioItems>>,
  holdings: Awaited<ReturnType<typeof loadHoldings>>,
  parts: ReturnType<typeof explicitParts>
) => {
  const byPortfolio = new Map<string, Map<string, number>>()
  for (const { item, section } of rows) {
    const h = holdings.get(holdingKey(item))
    if (!h || !item.assetId) continue
    const share = h.value > 0 ? portfolioItemValue(item, h, parts) / h.value : 1
    const shares = byPortfolio.get(section.portfolioId) ?? new Map()
    shares.set(item.assetId, (shares.get(item.assetId) ?? 0) + share)
    byPortfolio.set(section.portfolioId, shares)
  }
  return byPortfolio
}

type ItemRow = Awaited<ReturnType<typeof loadPortfolioItems>>[number]['item']
type Holding = NonNullable<
  ReturnType<Awaited<ReturnType<typeof loadHoldings>>['get']>
>

const toItemDto = (
  item: ItemRow,
  h: Holding,
  parts: ReturnType<typeof explicitParts>,
  overAllocated: Map<string, number>
): PortfolioItem => {
  const value = portfolioItemValue(item, h, parts)
  const share = h.value > 0 ? value / h.value : 1
  const gainWeight = toNumOrNull(item.gainWeight)
  // a gain weight hands it that share of the asset's gain
  const weight =
    gainWeight != null ? Math.min(100, Math.max(0, gainWeight)) / 100 : null
  const costBasis = weight != null ? weight * h.cost : share * h.cost
  const gain =
    weight != null
      ? weight * (h.cost > 0 ? h.value - h.cost : 0)
      : costBasis > 0
        ? value - costBasis
        : 0
  return {
    id: item.id,
    holding: h.ref,
    allocatedAmount: toNumOrNull(item.allocatedAmount),
    allocationMode: item.allocationMode,
    gainWeight,
    value,
    costBasis,
    gain,
    gainPercent: percentOf(gain, costBasis),
    overAllocatedBy:
      item.allocatedAmount != null ? (overAllocated.get(h.key) ?? null) : null,
  }
}

const toSectionDto = (
  s: {
    section: typeof portfolioSections.$inferSelect
    items: PortfolioItem[]
    value: number
    costBasis: number
    gain: number
  },
  totalValue: number
): PortfolioSection => {
  const targetPercent = toNumOrNull(s.section.targetPercent)
  const maxDeviation = toNumOrNull(s.section.maxDeviation)
  const actualPercent = percentOf(s.value, totalValue) ?? 0
  const drift = targetPercent != null ? actualPercent - targetPercent : null
  return {
    id: s.section.id,
    name: s.section.name,
    position: s.section.position,
    targetPercent,
    maxDeviation,
    items: s.items,
    value: s.value,
    costBasis: s.costBasis,
    gain: s.gain,
    gainPercent: percentOf(s.gain, s.costBasis),
    actualPercent,
    drift,
    isDrifting:
      drift != null && maxDeviation != null && Math.abs(drift) > maxDeviation,
  }
}

export const listPortfolios = async (
  user: UserScope
): Promise<PortfolioListItem[]> => {
  const [userPortfolios, sections, rows, holdings, sources] = await Promise.all(
    [
      db
        .select()
        .from(portfolios)
        .where(user.own(portfolios))
        .orderBy(asc(portfolios.createdAt)),
      db
        .select({ section: portfolioSections })
        .from(portfolioSections)
        .innerJoin(portfolios, eq(portfolioSections.portfolioId, portfolios.id))
        .where(user.own(portfolios))
        .orderBy(
          asc(portfolioSections.position),
          asc(portfolioSections.createdAt)
        )
        .then((r) => r.map(({ section }) => section)),
      loadPortfolioItems(user),
      loadHoldings(user),
      loadPerformanceSources(user),
    ]
  )
  if (!userPortfolios.length) return []

  const items = rows.map((r) => r.item)
  const parts = explicitParts(items, holdings)

  const overAllocated = new Map<string, number>()
  for (const [key, allocated] of parts.byValue) {
    const over = allocated - (holdings.get(key)?.value ?? 0)
    if (over > 0.005) overAllocated.set(key, over)
  }

  const itemsBySection = new Map<string, PortfolioItem[]>()
  for (const { item } of rows) {
    const h = holdings.get(holdingKey(item))
    if (!h) continue
    const list = itemsBySection.get(item.sectionId) ?? []
    list.push(toItemDto(item, h, parts, overAllocated))
    itemsBySection.set(item.sectionId, list)
  }

  const sharesByPortfolio = assetShares(rows, holdings, parts)
  return userPortfolios.map((portfolio) => {
    const own = sections
      .filter((s) => s.portfolioId === portfolio.id)
      .map((s) => {
        const list = itemsBySection.get(s.id) ?? []
        return {
          section: s,
          items: list,
          value: sumBy(list, (i) => i.value),
          costBasis: sumBy(list, (i) => i.costBasis),
          gain: sumBy(list, (i) => i.gain),
        }
      })
    const totalValue = sumBy(own, (s) => s.value)

    const sectionsDto = own.map((s) => toSectionDto(s, totalValue))

    const shares = sharesByPortfolio.get(portfolio.id) ?? new Map()
    return {
      ...mapPortfolioToDTO(portfolio),
      sections: sectionsDto,
      totalValue,
      totalCostBasis: sumBy(own, (s) => s.costBasis),
      totalGain: sumBy(own, (s) => s.gain),
      sparkline: gainSeries(buildPortfolioPerformance(sources, shares)),
    }
  })
}

export const portfolioPerformance = async (
  user: UserScope,
  id: string
): Promise<PortfolioPerformance> => {
  const [, rows, holdings, sources] = await Promise.all([
    requirePortfolio(user, id),
    loadPortfolioItems(user),
    loadHoldings(user),
    loadPerformanceSources(user),
  ])
  const parts = explicitParts(
    rows.map((r) => r.item),
    holdings
  )
  const shares = assetShares(rows, holdings, parts).get(id) ?? new Map()
  return buildPortfolioPerformance(sources, shares)
}

// sections and items have no user of their own: reach them through it
export const requirePortfolio = async (
  user: UserScope,
  id: string
): Promise<AppPortfolio> => {
  const [portfolio] = await db
    .select()
    .from(portfolios)
    .where(user.one(portfolios, id))
    .limit(1)
  if (!portfolio) throw apiError(404, ERROR_CODES.PORTFOLIO_NOT_FOUND)
  return portfolio
}

// an unnamed section holds one item and goes with it
const requireGroup = async (
  user: UserScope,
  portfolioId: string,
  sectionId: string
) => {
  const [row] = await db
    .select({ name: portfolioSections.name })
    .from(portfolioSections)
    .innerJoin(portfolios, eq(portfolioSections.portfolioId, portfolios.id))
    .where(
      and(
        user.one(portfolios, portfolioId),
        eq(portfolioSections.id, sectionId)
      )
    )
    .limit(1)
  if (!row) throw apiError(404, ERROR_CODES.SECTION_NOT_FOUND)
  if (row.name === null) throw apiError(400, ERROR_CODES.SECTION_NOT_GROUP)
}

export const createPortfolio = async (user: UserScope, body: PortfolioBody) => {
  await requireBelowLimit(user, 'portfolios')
  await db.insert(portfolios).values({
    userId: user.userId,
    name: body.name,
    description: body.description,
  })
}

export const updatePortfolio = async (
  user: UserScope,
  id: string,
  body: PortfolioBody
) => {
  const [updated] = await db
    .update(portfolios)
    .set({ name: body.name, description: body.description })
    .where(user.one(portfolios, id))
    .returning({ id: portfolios.id })
  if (!updated) throw apiError(404, ERROR_CODES.PORTFOLIO_NOT_FOUND)
}

export const deletePortfolio = async (user: UserScope, id: string) => {
  const [deleted] = await db
    .delete(portfolios)
    .where(user.one(portfolios, id))
    .returning({ id: portfolios.id })
  if (!deleted) throw apiError(404, ERROR_CODES.PORTFOLIO_NOT_FOUND)
}

const sectionFields = (body: PortfolioSectionBody) => ({
  name: body.name,
  targetPercent: toDecimal(body.targetPercent),
  maxDeviation: toDecimal(body.maxDeviation),
})

export const createSection = async (
  user: UserScope,
  portfolioId: string,
  body: PortfolioSectionBody
) => {
  await requirePortfolio(user, portfolioId)
  await requireBelowLimit(user, 'sectionsPerPortfolio', {
    scopeId: portfolioId,
  })
  await db.insert(portfolioSections).values({
    portfolioId,
    position: await nextSectionPosition(portfolioId),
    ...sectionFields(body),
  })
}

export const updateSection = async (
  user: UserScope,
  portfolioId: string,
  sectionId: string,
  body: PortfolioSectionBody
) => {
  await requireGroup(user, portfolioId, sectionId)
  await db
    .update(portfolioSections)
    .set(sectionFields(body))
    .where(eq(portfolioSections.id, sectionId))
}

export const deleteSection = async (
  user: UserScope,
  portfolioId: string,
  sectionId: string
) => {
  await requireGroup(user, portfolioId, sectionId)
  await db.delete(portfolioSections).where(eq(portfolioSections.id, sectionId))
}
