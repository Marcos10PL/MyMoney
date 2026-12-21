import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const data = await assetPurchases(userScope(event), id)

  return {
    success: true,
    message: 'Asset purchases fetched successfully',
    data,
  } satisfies APIResponse<AssetPurchase[]>
})
