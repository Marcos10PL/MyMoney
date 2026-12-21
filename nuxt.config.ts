// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  modules: ['@nuxt/eslint', '@nuxt/ui', 'nuxt-auth-utils', '@pinia/nuxt'],

  devtools: {
    enabled: true,
  },

  app: {
    head: {
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  css: ['~/assets/css/main.css'],

  colorMode: {
    preference: 'dark',
    fallback: 'dark',
    storageKey: 'mymoney-color-mode',
  },

  compatibilityDate: '2025-01-15',

  vite: {
    optimizeDeps: {
      include: ['vue3-apexcharts'],
    },
  },

  // typecheck the tests too
  typescript: {
    sharedTsConfig: { include: ['../test/**/*'] },
    nodeTsConfig: { include: ['../vitest.config.ts'] },
  },

  eslint: {
    config: {
      stylistic: {
        commaDangle: 'never',
        braceStyle: '1tbs',
      },
    },
  },
})
