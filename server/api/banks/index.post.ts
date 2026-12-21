import { bankSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, bankSchema.parse)
  const data = await createBank(userScope(event), body)

  return {
    success: true,
    message: 'Bank created successfully',
    data,
  } satisfies APIResponse<Bank>
})
