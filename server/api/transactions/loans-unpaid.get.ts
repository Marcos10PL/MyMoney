import { searchQuerySchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { search } = await getValidatedQuery(event, searchQuerySchema.parse)
  const data = await listUnpaidLoans(userScope(event), search)

  return {
    success: true,
    message: 'Unpaid loans fetched successfully',
    data,
  } satisfies APIResponse<UnpaidLoan[]>
})
