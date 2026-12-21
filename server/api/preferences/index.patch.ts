import { userPreferencesSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, userPreferencesSchema.parse)
  await savePreferences(userScope(event), body)

  return {
    success: true,
    message: 'Preferences saved',
  } satisfies APIResponse
})
