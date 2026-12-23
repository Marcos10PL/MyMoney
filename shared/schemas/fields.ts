import { z } from 'zod'
import { VALIDATION } from '#shared/utils/const'
import { isNotBeforeMinDay, isNotFutureDay } from '#shared/utils/dates'
import { hasMaxDecimals } from '#shared/utils/money'

// rules, not sentences: the app words the keys (app/utils/validation.ts)
export type ValidationKey =
  | 'required'
  | 'maxDecimals'
  | 'dateInFuture'
  | 'dateBeforeMin'
  | 'transferSameAccount'

// an object with a check across its fields; the check runs even while other
// fields still fail, so a form shows every missing field at once (Zod skips
// it by default)
export const crossChecked = <S extends z.ZodRawShape>(
  shape: S,
  check: Parameters<z.ZodObject<S>['superRefine']>[0]
) =>
  z.object(shape).superRefine(check, {
    when: ({ value }) => typeof value === 'object' && value !== null,
  })

export const issue = (
  key: ValidationKey,
  params?: Record<string, unknown>
) => ({
  params: { key, ...params },
})

export const idField = z.uuid()

export const textField = (max: number) => z.string().trim().min(1).max(max)

// an empty field is stored as null
export const optionalTextField = (max: number) =>
  textField(max)
    .nullish()
    .or(z.literal(''))
    .transform((v) => v || null)

export const decimalField = (min = 0, max?: number, scale = 2) =>
  (max != null ? z.number().min(min).max(max) : z.number().min(min)).refine(
    (v) => hasMaxDecimals(v, scale),
    issue('maxDecimals', { scale })
  )

// a balance can be below zero (a credit card, an overdraft)
export const signedAmountField = decimalField(
  -VALIDATION.TRANSACTION_AMOUNT_MAX,
  VALIDATION.TRANSACTION_AMOUNT_MAX
)

const withinDays = <T extends z.ZodType<string>>(field: T) =>
  field
    .refine(isNotFutureDay, issue('dateInFuture'))
    .refine(isNotBeforeMinDay, issue('dateBeforeMin'))

export const dayField = withinDays(z.iso.date())

export const loginField = textField(VALIDATION.LOGIN_MAX_LENGTH)

export const passwordField = z
  .string()
  .trim()
  .min(1)
  .max(VALIDATION.PASSWORD_MAX_LENGTH)
