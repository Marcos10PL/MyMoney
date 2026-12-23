export default defineEventHandler(async (event) => {
  const isApi = event.path.startsWith('/api')

  const isAuthAction =
    event.path.startsWith('/api/auth') ||
    event.path.startsWith('/api/_') ||
    event.path.startsWith('/api/public') ||
    event.path.startsWith('/api/mcp')

  if (isApi && !isAuthAction) {
    const session = await getUserSession(event)
    const role = session?.user && (await activeUserRole(session.user.id))

    if (!session?.user || !role) {
      await clearUserSession(event)
      throw apiError(401, ERROR_CODES.UNAUTHORIZED)
    }

    event.context.userSession = { ...session, user: { ...session.user, role } }
  }
})
