import type { H3Event } from 'h3'
import { ilike, inArray, sql, type Column } from 'drizzle-orm'
import { transactions } from '~~/server/db/schema'

export const getEventContext = (event: H3Event) => {
  return event.context.userSession
}

const INFLOW_TYPES: AppTransactionType[] = [
  TRANSACTION_TYPES.INCOME,
  TRANSACTION_TYPES.LOAN_RETURNED,
  TRANSACTION_TYPES.INVESTMENT_SELL,
]
const OUTFLOW_TYPES: AppTransactionType[] = [
  TRANSACTION_TYPES.EXPENSE,
  TRANSACTION_TYPES.LOAN_GIVEN,
  TRANSACTION_TYPES.INVESTMENT_BUY,
]

// a trade from outside the app moves no balance; an adjustment is signed
export const balanceDeltaSql = sql`case
  when ${transactions.accountId} is null then 0
  when ${transactions.type} = ${TRANSACTION_TYPES.ADJUSTMENT} then ${transactions.amount}
  when ${inArray(transactions.type, INFLOW_TYPES)} then ${transactions.amount}
  when ${inArray(transactions.type, OUTFLOW_TYPES)} then -${transactions.amount}
  when ${transactions.type} = ${TRANSACTION_TYPES.TRANSFER} then
    case when ${transactions.toAccountId} is null
      then ${transactions.amount} else -${transactions.amount} end
  else 0
end`

// uncategorized income/expense (starting balances) stays out of totals
export const sumIf = (type: AppTransactionType) =>
  sql<string>`sum(case when ${transactions.type} = ${type} and ${transactions.categoryId} is not null then ${transactions.amount} else 0 end)`

// a search term as typed: % and _ match themselves, not any text
export const containsText = (column: Column, term: string) =>
  ilike(column, `%${term.replace(/[\\%_]/g, '\\$&')}%`)

// numeric columns come as strings: a number (0 when empty), or null kept
export const toNum = (v: string | null | undefined) => parseFloat(v ?? '') || 0
export const toNumOrNull = (v: string | null) =>
  v == null ? null : parseFloat(v)
export const toDecimal = (v: number | null) => (v == null ? null : String(v))

export const apiError = (
  statusCode: number,
  code: ErrorCode,
  params?: ApiErrorData['params']
) =>
  createError({
    statusCode,
    message: code,
    data: { code, params } satisfies ApiErrorData,
  })

export const utcDay = (date: Date) => date.toISOString().slice(0, 10)
