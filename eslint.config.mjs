// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'
import prettier from 'eslint-config-prettier'

export default withNuxt(
  {
    ignores: ['.nuxt/**', '.output/**', 'dist/**', 'node_modules/**'],
  },
  // queries go through user-scoped services, never straight to the db
  {
    files: ['server/api/**', 'server/middleware/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '~~/server/db/*',
                '~~/server/db/**',
                'drizzle-orm',
                'drizzle-orm/*',
              ],
              message:
                'No database access in endpoints: call a service from server/utils/services with userScope(event).',
            },
          ],
        },
      ],
    },
  },
  prettier
)
