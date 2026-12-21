import { eq, ne } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { banks } from '~~/server/db/schema'
import type { BankBody } from '#shared/schemas'

export const listBanks = async (user: UserScope): Promise<Bank[]> =>
  (await db.select().from(banks).where(user.own(banks))).map(mapBankToDTO)

const requireFreeName = async (user: UserScope, name: string, id?: string) => {
  const [duplicate] = await db
    .select({ id: banks.id })
    .from(banks)
    .where(
      user.own(banks, eq(banks.name, name), id ? ne(banks.id, id) : undefined)
    )
  if (duplicate) throw apiError(409, ERROR_CODES.BANK_NAME_TAKEN)
}

export const createBank = async (
  user: UserScope,
  body: BankBody
): Promise<Bank> => {
  await Promise.all([
    requireFreeName(user, body.name),
    requireBelowLimit(user, 'banks'),
  ])
  const [bank] = await db
    .insert(banks)
    .values({ userId: user.userId, name: body.name })
    .returning()
  if (!bank) throw apiError(500, ERROR_CODES.SAVE_FAILED)
  return mapBankToDTO(bank)
}

export const updateBank = async (
  user: UserScope,
  id: string,
  body: BankBody
): Promise<Bank> => {
  await requireFreeName(user, body.name, id)
  const [bank] = await db
    .update(banks)
    .set({ name: body.name })
    .where(user.one(banks, id))
    .returning()
  if (!bank) throw apiError(404, ERROR_CODES.BANK_NOT_FOUND)
  return mapBankToDTO(bank)
}

export const deleteBank = async (user: UserScope, id: string) => {
  const [bank] = await db
    .delete(banks)
    .where(user.one(banks, id))
    .returning({ id: banks.id })
  if (!bank) throw apiError(404, ERROR_CODES.BANK_NOT_FOUND)
}
