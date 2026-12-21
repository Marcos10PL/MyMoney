export default defineEventHandler(async (event) => {
  const data = await listBanks(userScope(event))

  return {
    success: true,
    message: 'Banks fetched successfully',
    data,
  } satisfies APIResponse<Bank[]>
})
