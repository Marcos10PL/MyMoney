export default defineNuxtRouteMiddleware((to) => {
  const { loggedIn } = useUserSession()

  const isPublic = [LINKS.LOGIN, LINKS.REGISTER].some((p) =>
    to.path.endsWith(p)
  )

  if (!loggedIn.value && !isPublic) {
    return navigateTo(LINKS.LOGIN)
  }

  if (loggedIn.value && isPublic) {
    return navigateTo(LINKS.DASHBOARD)
  }
})
