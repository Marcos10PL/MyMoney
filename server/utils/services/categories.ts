import { and, count, eq, ne } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { categories, transactions } from '~~/server/db/schema'
import type { CategoryBody } from '#shared/schemas'

export const listCategories = async (user: UserScope): Promise<Category[]> => {
  const [result, usage] = await Promise.all([
    db
      .select()
      .from(categories)
      .where(user.own(categories))
      .orderBy(categories.createdAt),
    categoryUsage(user),
  ])

  return result.map((category) =>
    mapCategoryToDTO(category, usage[category.id])
  )
}

const requireFreeName = async (
  user: UserScope,
  body: CategoryBody,
  id?: string
) => {
  const [duplicate] = await db
    .select({ id: categories.id })
    .from(categories)
    .where(
      user.own(
        categories,
        eq(categories.name, body.name),
        eq(categories.type, body.type),
        id ? ne(categories.id, id) : undefined
      )
    )
  if (duplicate) throw apiError(409, ERROR_CODES.CATEGORY_NAME_TAKEN)
}

export const createCategory = async (
  user: UserScope,
  body: CategoryBody
): Promise<Category> => {
  await Promise.all([
    requireFreeName(user, body),
    requireBelowLimit(user, 'categories'),
  ])
  const [category] = await db
    .insert(categories)
    .values({ userId: user.userId, name: body.name, type: body.type })
    .returning()
  if (!category) throw apiError(500, ERROR_CODES.SAVE_FAILED)
  return mapCategoryToDTO(category)
}

export const updateCategory = async (
  user: UserScope,
  id: string,
  body: CategoryBody
): Promise<Category> => {
  await requireFreeName(user, body, id)
  // the kind is fixed once created: its transactions are of that kind
  const [category] = await db
    .update(categories)
    .set({ name: body.name })
    .where(and(user.one(categories, id), eq(categories.type, body.type)))
    .returning()
  if (!category) throw apiError(404, ERROR_CODES.CATEGORY_NOT_FOUND)
  return mapCategoryToDTO(category)
}

// moved, not deleted: deleting them would change past months
export const deleteCategory = async (
  user: UserScope,
  id: string,
  { moveTo, withTransactions }: { moveTo?: string; withTransactions: boolean }
) => {
  const ofCategory = user.own(transactions, eq(transactions.categoryId, id))

  await db.transaction(async (tx) => {
    const [category] = await tx
      .select()
      .from(categories)
      .where(user.one(categories, id))
    if (!category) throw apiError(404, ERROR_CODES.CATEGORY_NOT_FOUND)

    if (moveTo) {
      const [target] = await tx
        .select()
        .from(categories)
        .where(user.one(categories, moveTo))
      if (!target || target.id === id || target.type !== category.type)
        throw apiError(400, ERROR_CODES.CATEGORY_MOVE_TARGET_INVALID)
      await tx
        .update(transactions)
        .set({ categoryId: moveTo })
        .where(ofCategory)
    } else if (withTransactions) {
      const keep = await keepReconciles(user, tx, [], ofCategory)
      await tx.delete(transactions).where(ofCategory)
      await keep()
    } else {
      const [used] = await tx
        .select({ n: count() })
        .from(transactions)
        .where(ofCategory)
      if (used?.n) throw apiError(409, ERROR_CODES.CATEGORY_HAS_TRANSACTIONS)
    }

    await tx.delete(categories).where(user.one(categories, id))
  })
}
