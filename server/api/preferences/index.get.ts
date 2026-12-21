export default defineEventHandler(async (event) => {
  const data = await getPreferences(userScope(event))

  return {
    success: true,
    message: 'Preferences fetched successfully',
    data,
  } satisfies APIResponse<UserPreferences>
})
