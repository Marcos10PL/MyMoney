import { assetSnapshotParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id, snapshotId } = await getValidatedRouterParams(
    event,
    assetSnapshotParamSchema.parse
  )
  await deleteSnapshot(userScope(event), id, snapshotId)

  return { success: true, message: 'Snapshot deleted' } satisfies APIResponse
})
