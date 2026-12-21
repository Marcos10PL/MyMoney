import { assetDeleteQuerySchema, idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const { withTrades } = await getValidatedQuery(
    event,
    assetDeleteQuerySchema.parse
  )
  await deleteAsset(userScope(event), id, withTrades)

  return {
    success: true,
    message: 'Asset deleted successfully',
  } satisfies APIResponse
})
