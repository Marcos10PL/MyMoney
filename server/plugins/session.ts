export default defineNitroPlugin(() => {
  sessionHooks.hook('fetch', async (session, event) => {
    if (!session.user || (await isActiveUser(session.user.id))) return
    await clearUserSession(event)
    throw apiError(401, ERROR_CODES.UNAUTHORIZED)
  })
})
