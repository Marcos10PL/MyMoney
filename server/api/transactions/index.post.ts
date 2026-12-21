import { transactionSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, transactionSchema.parse)

  await createTransaction(userScope(event), body)

  return {
    success: true,
    message: 'Transaction created successfully',
  } satisfies APIResponse
})
