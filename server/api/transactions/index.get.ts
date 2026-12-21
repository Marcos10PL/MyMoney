import { transactionsQuerySchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const query = await getValidatedQuery(event, transactionsQuerySchema.parse)

  return {
    success: true,
    message: 'Transactions fetched successfully',
    ...(await listTransactions(userScope(event), query)),
  } satisfies APIResponse<TransactionsPage['data']> & TransactionsPage
})
