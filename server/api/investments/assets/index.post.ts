import { assetSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, assetSchema.parse)
  await createAsset(userScope(event), body)

  return {
    success: true,
    message: 'Asset created successfully',
  } satisfies APIResponse
})
