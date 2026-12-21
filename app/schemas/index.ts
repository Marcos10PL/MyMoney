import { z } from 'zod'
import {
  dayField,
  decimalField,
  idField,
  issue,
  optionalTextField,
  textField,
} from '#shared/schemas/fields'

export const portfolioItemFormSchema = z
  .object({
    kind: z.enum(HOLDING_KINDS),
    holdingId: z.string().min(1),
    share: z.enum(['whole', 'value', 'cost']),
    allocatedAmount: decimalField().nullable(),
    gainWeight: decimalField(0, 100).nullable(),
    // 'own': on its own, with the target here; else a group's id
    place: z.string().min(1),
    targetPercent: decimalField(0, 100).nullable(),
    maxDeviation: decimalField(0, 100).nullable(),
  })
  .superRefine((d, ctx) => {
    if (d.share !== 'whole' && !d.allocatedAmount)
      ctx.addIssue({
        code: 'custom',
        path: ['allocatedAmount'],
        ...issue('amountRequired'),
      })
  })

export const investmentBuySchema = z.object({
  assetId: idField,
  accountId: idField,
  amount: decimalField(0.01, VALIDATION.TRANSACTION_AMOUNT_MAX),
  date: dayField,
  name: textField(
    VALIDATION.TRANSACTION_NAME_MIN_LENGTH,
    VALIDATION.TRANSACTION_NAME_MAX_LENGTH
  ).optional(),
  description: optionalTextField(
    VALIDATION.TRANSACTION_DESCRIPTION_MIN_LENGTH,
    VALIDATION.TRANSACTION_DESCRIPTION_MAX_LENGTH
  ),
  type: z
    .enum([TRANSACTION_TYPES.INVESTMENT_BUY, TRANSACTION_TYPES.INVESTMENT_SELL])
    .default(TRANSACTION_TYPES.INVESTMENT_BUY),
})

export type PortfolioItemForm = z.output<typeof portfolioItemFormSchema>
export type InvestmentBuyBody = z.output<typeof investmentBuySchema>
