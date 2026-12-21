import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const data = await listSnapshots(userScope(event), id)

  return {
    success: true,
    message: 'Snapshots fetched successfully',
    data,
  } satisfies APIResponse<AssetSnapshot[]>
})
