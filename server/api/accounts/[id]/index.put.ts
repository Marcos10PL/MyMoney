import { idParamSchema } from '~~/server/schema/query'
import { accountSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, accountSchema.parse)
  const data = await updateAccount(userScope(event), id, body)

  return {
    success: true,
    message: 'Account updated successfully',
    data,
  } satisfies APIResponse<Account>
})
