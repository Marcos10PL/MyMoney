import { accountDeleteQuerySchema, idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const { withTransfers } = await getValidatedQuery(
    event,
    accountDeleteQuerySchema.parse
  )
  await deleteAccount(userScope(event), id, withTransfers)

  return {
    success: true,
    message: 'Account deleted successfully',
  } satisfies APIResponse
})
