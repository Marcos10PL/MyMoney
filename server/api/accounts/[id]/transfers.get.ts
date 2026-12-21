import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const data = await accountTransferImpact(userScope(event), id)

  return {
    success: true,
    message: 'Transfer impact fetched successfully',
    data,
  } satisfies APIResponse<AccountTransferImpact[]>
})
