import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)

  await deleteTransaction(userScope(event), id)

  return {
    success: true,
    message: 'Transaction deleted successfully',
  } satisfies APIResponse
})
