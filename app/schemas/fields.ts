import { z } from 'zod'

export const passwordFieldSchema = z
  .string()
  .trim()
  .min(
    VALIDATION.PASSWORD_MIN_LENGTH,
    `Hasło musi mieć co najmniej ${VALIDATION.PASSWORD_MIN_LENGTH} znaków.`
  )

export const loginFieldSchema = z
  .string()
  .trim()
  .min(VALIDATION.LOGIN_MIN_LENGTH, 'Login jest zbyt krótki.')

export const idFieldSchema = z.uuid('Pole jest wymagane')

export const decimalFieldSchema = (min = 0, max?: number, scale = 2) => {
  const number = z.number('Pole jest wymagane')
  return (max != null ? number.min(min).max(max) : number.min(min)).refine(
    (v) => hasMaxDecimals(v, scale),
    `Maksymalnie ${scale} ${plural(scale, ['miejsce', 'miejsca', 'miejsc'])} po przecinku`
  )
}

export const textFieldSchema = (min: number, max: number) =>
  z
    .string()
    .trim()
    .min(min, `Minimalna długość pola: ${min}`)
    .max(max, `Maksymalna długość pola: ${max}`)
