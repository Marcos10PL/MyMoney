import { z } from 'zod'
import { VALIDATION } from '#shared/utils/const'
import { isNotBeforeMinDay, isNotFutureDay } from '#shared/utils/dates'
import { hasMaxDecimals } from '#shared/utils/money'

// rules, not sentences: the app words the keys (app/utils/validation.ts)
export type ValidationKey =
  | 'loginTooShort'
  | 'passwordTooShort'
  | 'maxDecimals'
  | 'dateInFuture'
  | 'dateBeforeMin'
  | 'categoryRequired'
  | 'transferTargetRequired'
  | 'transferSameAccount'
  | 'counterpartyRequired'
  | 'loanRequired'
  | 'assetRequired'
  | 'holdingRequired'
  | 'amountRequired'

export const issue = (
  key: ValidationKey,
  params?: Record<string, unknown>
) => ({
  params: { key, ...params },
})

export const idField = z.uuid()

export const textField = (min: number, max: number) =>
  z.string().trim().min(min).max(max)

// an empty field is stored as null
export const optionalTextField = (min: number, max: number) =>
  textField(min, max)
    .nullish()
    .or(z.literal(''))
    .transform((v) => v || null)

export const decimalField = (min = 0, max?: number, scale = 2) =>
  (max != null ? z.number().min(min).max(max) : z.number().min(min)).refine(
    (v) => hasMaxDecimals(v, scale),
    issue('maxDecimals', { scale })
  )

const withinDays = <T extends z.ZodType<string>>(field: T) =>
  field
    .refine(isNotFutureDay, issue('dateInFuture'))
    .refine(isNotBeforeMinDay, issue('dateBeforeMin'))

export const dayField = withinDays(z.iso.date())

// the length checks as refinements: these fields have sentences of their own
export const loginField = z
  .string()
  .trim()
  .max(VALIDATION.LOGIN_MAX_LENGTH)
  .refine(
    (v) => v.length >= VALIDATION.LOGIN_MIN_LENGTH,
    issue('loginTooShort')
  )

export const passwordField = z
  .string()
  .trim()
  .refine(
    (v) => v.length >= VALIDATION.PASSWORD_MIN_LENGTH,
    issue('passwordTooShort', { min: VALIDATION.PASSWORD_MIN_LENGTH })
  )
