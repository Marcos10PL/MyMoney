import { balanceOnQuerySchema, idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const query = await getValidatedQuery(event, balanceOnQuerySchema.parse)
  const data = await accountBalanceOn(userScope(event), id, query)

  return {
    success: true,
    message: 'Balance fetched successfully',
    data,
  } satisfies APIResponse<{ balance: number; reconciled: number }>
})
