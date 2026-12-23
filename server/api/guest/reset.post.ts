export default defineEventHandler(async (event) => {
  await resetGuest(userScope(event))

  return {
    success: true,
    message: 'Sample data restored',
  } satisfies APIResponse
})
