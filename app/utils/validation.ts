import type { z } from 'zod'
import type { ValidationKey } from '#shared/schemas/fields'

type Params = Record<string, unknown>

export type FormState<S extends z.ZodType> = {
  [K in keyof z.input<S>]: Exclude<z.input<S>[K], null>
}

const REQUIRED = 'Pole jest wymagane'

const MESSAGES: Record<ValidationKey, (p: Params) => string> = {
  required: () => REQUIRED,
  maxDecimals: ({ scale }) =>
    `Maksymalnie ${scale} ${plural(Number(scale), ['miejsce', 'miejsca', 'miejsc'])} po przecinku`,
  dateInFuture: () => 'Data nie może być z przyszłości',
  dateBeforeMin: () =>
    `Data nie może być wcześniejsza niż ${formatDate(MIN_DATE)}`,
  transferSameAccount: () => 'Konto docelowe musi być inne niż konto źródłowe',
}

const number = (n: number | bigint) => n.toLocaleString('pl-PL')

export const validationMessage: z.core.$ZodErrorMap = (iss) => {
  switch (iss.code) {
    case 'custom': {
      const key = iss.params?.key as ValidationKey | undefined
      return key && MESSAGES[key] ? MESSAGES[key](iss.params!) : undefined
    }
    case 'invalid_type': {
      if (iss.input != null && !Number.isNaN(iss.input)) return undefined
      return REQUIRED
    }
    case 'invalid_value':
      return REQUIRED
    case 'invalid_format':
      return ['uuid', 'date', 'datetime'].includes(iss.format)
        ? REQUIRED
        : undefined
    case 'too_small':
      if (iss.origin === 'string') return REQUIRED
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
