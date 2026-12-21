import { assetSchema } from '#shared/schemas'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, assetSchema.parse)
  await updateAsset(userScope(event), id, body)

  return {
    success: true,
    message: 'Asset updated successfully',
  } satisfies APIResponse
})
