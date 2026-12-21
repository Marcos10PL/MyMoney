import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  await deleteBank(userScope(event), id)

  return {
    success: true,
    message: 'Bank deleted successfully',
  } satisfies APIResponse
})
