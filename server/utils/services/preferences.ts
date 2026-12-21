import { eq, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { userPreferences } from '~~/server/db/schema'

export const getPreferences = async (
  user: UserScope
): Promise<UserPreferences> => {
  const [row] = await db
    .select({ data: userPreferences.data })
    .from(userPreferences)
    .where(eq(userPreferences.userId, user.userId))

  return row?.data ?? {}
}

export const savePreferences = async (
  user: UserScope,
  body: UserPreferences
): Promise<void> => {
  await db
    .insert(userPreferences)
    .values({ userId: user.userId, data: body })
    .onConflictDoUpdate({
      target: userPreferences.userId,
      set: {
        data: sql`${userPreferences.data} || ${JSON.stringify(body)}::jsonb`,
        updatedAt: new Date(),
      },
    })
}
