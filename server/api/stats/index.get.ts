export default defineEventHandler(async (event) => {
  const data = await getDashboardStats(userScope(event))

  return {
    success: true,
    message: 'Dashboard data fetched successfully',
    data,
  } satisfies APIResponse<DashboardStats>
})
