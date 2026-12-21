import { alias } from 'drizzle-orm/pg-core'
import { and, desc, eq, inArray, sql } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import { transactions } from '~~/server/db/schema'

const returns = alias(transactions, 'returns')

export const listDebtors = async (user: UserScope): Promise<Debtor[]> => {
  const loanRows = await db
    .select({
      id: transactions.id,
      type: transactions.type,
      counterparty: transactions.counterparty,
      amount: transactions.amount,
      loanId: transactions.transactionId,
    })
    .from(transactions)
    .where(
      user.own(
        transactions,
        inArray(transactions.type, [
          TRANSACTION_TYPES.LOAN_GIVEN,
          TRANSACTION_TYPES.LOAN_RETURNED,
        ])
      )
    )

  const remaining = new Map<string, { counterparty: string; left: number }>()
  for (const r of loanRows)
    if (r.type === TRANSACTION_TYPES.LOAN_GIVEN)
      remaining.set(r.id, {
        counterparty: r.counterparty!,
        left: toNum(r.amount),
      })
  for (const r of loanRows) {
    if (r.type !== TRANSACTION_TYPES.LOAN_RETURNED || !r.loanId) continue
    const loan = remaining.get(r.loanId)
    if (loan) loan.left -= toNum(r.amount)
    else console.warn(`[debtors] loan return ${r.id}: unknown loan ${r.loanId}`)
  }

  const debtorsMap = new Map<string, Debtor>()
  for (const { counterparty, left } of remaining.values()) {
    if (roundTo(left) <= 0) continue
    const debtor = debtorsMap.get(counterparty) ?? {
      counterparty,
      amountToPay: 0,
      loansCount: 0,
    }
    debtor.amountToPay += left
    debtor.loansCount++
    debtorsMap.set(counterparty, debtor)
  }
  return [...debtorsMap.values()]
}

export const listUnpaidLoans = (
  user: UserScope,
  search?: string
): Promise<UnpaidLoan[]> =>
  db
    .select({
      id: transactions.id,
      name: transactions.name,
      amount: transactions.amount,
      counterparty: transactions.counterparty,
      remainingAmount:
        sql<number>`(${transactions.amount} - COALESCE(SUM(${returns.amount}), 0))`
          .mapWith(Number)
          .as('remaining_amount'),
    })
    .from(transactions)
    .leftJoin(
      returns,
      and(
        eq(returns.transactionId, transactions.id),
        eq(returns.type, TRANSACTION_TYPES.LOAN_RETURNED)
      )
    )
    .where(
      user.own(
        transactions,
        eq(transactions.type, TRANSACTION_TYPES.LOAN_GIVEN),
        search ? containsText(transactions.name, search) : undefined
      )
    )
    .groupBy(
      transactions.id,
      transactions.name,
      transactions.amount,
      transactions.counterparty
    )
    .having(sql`COALESCE(SUM(${returns.amount}), 0) < ${transactions.amount}`)
    .orderBy(desc(transactions.date))
    .limit(20)
