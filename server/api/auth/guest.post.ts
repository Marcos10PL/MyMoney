import type { UserSession } from '#auth-utils'

export default defineEventHandler(async (event) => {
  const user = await createGuest()

  await setUserSession(event, { user, loggedInAt: new Date().toISOString() })

  return {
    success: true,
    message: 'Guest created',
    data: { user },
  } satisfies APIResponse<{ user: UserSession['user'] }>
})
