import { bankSchema } from '#shared/schemas'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, bankSchema.parse)
  const data = await updateBank(userScope(event), id, body)

  return {
    success: true,
    message: 'Bank updated successfully',
    data,
  } satisfies APIResponse<Bank>
})
