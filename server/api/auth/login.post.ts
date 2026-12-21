import type { UserSession } from '#auth-utils'
import { loginSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const { login, password } = await readValidatedBody(event, loginSchema.parse)
  const user = await authenticate(login, password)

  await setUserSession(event, { user, loggedInAt: new Date().toISOString() })

  return {
    success: true,
    message: 'Login successful',
    data: { user },
  } satisfies APIResponse<{ user: UserSession['user'] }>
})
