import { accountSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, accountSchema.parse)
  const data = await createAccount(userScope(event), body)

  return {
    success: true,
    message: 'Account created successfully',
    data,
  } satisfies APIResponse<Account>
})
