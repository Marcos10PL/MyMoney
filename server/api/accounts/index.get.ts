export default defineEventHandler(async (event) => {
  const data = await listAccounts(userScope(event))

  return {
    success: true,
    message: 'Accounts fetched successfully',
    data,
  } satisfies APIResponse<Account[]>
})
