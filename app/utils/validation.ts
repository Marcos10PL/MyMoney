import type { z } from 'zod'
import type { ValidationKey } from '#shared/schemas/fields'

type Params = Record<string, unknown>

export type FormState<S extends z.ZodType> = {
  [K in keyof z.input<S>]: Exclude<z.input<S>[K], null>
}

const MESSAGES: Record<ValidationKey, (p: Params) => string> = {
  loginTooShort: () => 'Login jest zbyt krótki',
  passwordTooShort: ({ min }) =>
    `Hasło musi mieć co najmniej ${min} ${plural(Number(min), ['znak', 'znaki', 'znaków'])}`,
  maxDecimals: ({ scale }) =>
    `Maksymalnie ${scale} ${plural(Number(scale), ['miejsce', 'miejsca', 'miejsc'])} po przecinku`,
  dateInFuture: () => 'Data nie może być z przyszłości',
  dateBeforeMin: () =>
    `Data nie może być wcześniejsza niż ${formatDate(MIN_DATE)}`,
  categoryRequired: () => 'Kategoria jest wymagana',
  transferTargetRequired: () =>
    'Konto docelowe jest wymagane dla przelewu wewnętrznego',
  transferSameAccount: () => 'Konto docelowe musi być inne niż konto źródłowe',
  counterpartyRequired: () => 'Kontrahent jest wymagany dla pożyczek',
  loanRequired: () => 'Przy spłacie wymagany jest wybór pożyczki',
  assetRequired: () => 'Aktywo jest wymagane',
  holdingRequired: () => 'Wymagany wybór konta albo aktywa',
  amountRequired: () => 'Kwota jest wymagana',
}

const REQUIRED = 'Pole jest wymagane'
const number = (n: number | bigint) => n.toLocaleString('pl-PL')

export const validationMessage: z.core.$ZodErrorMap = (iss) => {
  switch (iss.code) {
    case 'custom': {
      const key = iss.params?.key as ValidationKey | undefined
      return key && MESSAGES[key] ? MESSAGES[key](iss.params!) : undefined
    }
    case 'invalid_type': {
      if (iss.input != null && !Number.isNaN(iss.input)) return undefined
      const format = (iss.inst as { format?: string } | undefined)?.format
      return format === 'date' || format === 'datetime'
        ? 'Data jest wymagana'
        : REQUIRED
    }
    case 'invalid_value':
      return 'Wymagany wybór jednej z opcji'
    case 'invalid_format':
      if (iss.format === 'uuid') return REQUIRED
      if (iss.format === 'datetime' || iss.format === 'date')
        return 'Data jest wymagana'
      return undefined
    case 'too_small':
      if (iss.origin === 'string')
        return Number(iss.minimum) <= 1
          ? REQUIRED
          : `Minimalna długość pola: ${iss.minimum}`
      if (iss.origin === 'number')
        return `Minimalna wartość: ${number(iss.minimum)}`
      return undefined
    case 'too_big':
      if (iss.origin === 'string')
        return `Maksymalna długość pola: ${iss.maximum}`
      if (iss.origin === 'number')
        return `Maksymalna wartość: ${number(iss.maximum)}`
      return undefined
  }
}
