import { assetSnapshotSchema } from '#shared/schemas'
import { assetSnapshotParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id, snapshotId } = await getValidatedRouterParams(
    event,
    assetSnapshotParamSchema.parse
  )
  const body = await readValidatedBody(event, assetSnapshotSchema.parse)
  await updateSnapshot(userScope(event), id, snapshotId, body)

  return { success: true, message: 'Snapshot updated' } satisfies APIResponse
})
