export default defineNuxtPlugin(() => {
  const { fetch: refreshSession } = useUserSession()

  const originalFetch = globalThis.$fetch
  let loggingOut = false

  globalThis.$fetch = $fetch.create({
    onResponseError: async ({ response, request }) => {
      if (import.meta.dev)
        console.error(`${response.status} ${String(request)}`, response._data)

      const url = new URL(String(request), 'http://localhost')
      const isAuthEndpoint =
        url.pathname.endsWith('/api/auth/login') ||
        url.pathname.endsWith('/api/auth/logout')

      if (response.status === 401 && !isAuthEndpoint && !loggingOut) {
        loggingOut = true
        try {
          await originalFetch('/api/auth/logout', { method: 'POST' })
          await refreshSession()
          await leaveToLogin('expired')
        } finally {
          loggingOut = false
        }
      }
    },
  }) as typeof $fetch
})
