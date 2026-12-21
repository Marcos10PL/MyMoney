import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  await deletePortfolio(userScope(event), id)

  return {
    success: true,
    message: 'Portfolio deleted successfully',
  } satisfies APIResponse
})
