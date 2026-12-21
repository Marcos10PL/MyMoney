import { transactionSummaryQuerySchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const query = await getValidatedQuery(
    event,
    transactionSummaryQuerySchema.parse
  )
  const data = await transactionsSummary(userScope(event), query)

  return {
    success: true,
    message: 'Transactions summary fetched successfully',
    data,
  } satisfies APIResponse<TransactionsSummary>
})
