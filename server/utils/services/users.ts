import { and, eq, isNull } from 'drizzle-orm'
import type { UserSession } from '#auth-utils'
import { db } from '~~/server/db/conn'
import { users } from '~~/server/db/schema'

export const authenticate = async (
  login: string,
  password: string
): Promise<UserSession['user']> => {
  const [user] = await db
    .select()
    .from(users)
    .where(and(eq(users.login, login), isNull(users.deletedAt)))
    .limit(1)

  const isPasswordCorrect = await verifyPassword(user?.password || '', password)
  if (!user || !isPasswordCorrect)
    throw apiError(401, ERROR_CODES.INVALID_CREDENTIALS)

  return { id: user.id, login: user.login, role: user.role }
}

export const activeUserRole = async (id: string) => {
  const [user] = await db
    .select({ role: users.role })
    .from(users)
    .where(and(eq(users.id, id), isNull(users.deletedAt)))
    .limit(1)
  return user?.role ?? null
}
