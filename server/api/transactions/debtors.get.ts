export default defineEventHandler(async (event) => {
  const data = await listDebtors(userScope(event))

  return {
    success: true,
    message: 'Debtors fetched successfully',
    data,
  } satisfies APIResponse<Debtor[]>
})
