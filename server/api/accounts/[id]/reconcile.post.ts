import { idParamSchema } from '~~/server/schema/query'
import { reconcileSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, reconcileSchema.parse)
  await reconcileAccount(userScope(event), id, body)

  return {
    success: true,
    message: 'Account reconciled successfully',
  } satisfies APIResponse
})
