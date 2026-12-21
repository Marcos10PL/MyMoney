import { transactionSchema } from '#shared/schemas'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, transactionSchema.parse)

  await updateTransaction(userScope(event), id, body)

  return {
    success: true,
    message: 'Transaction updated successfully',
  } satisfies APIResponse
})
