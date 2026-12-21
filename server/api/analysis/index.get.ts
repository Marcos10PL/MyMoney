export default defineEventHandler(async (event) => {
  const data = await getMonthlyAnalysis(userScope(event))

  return {
    success: true,
    message: 'Monthly analysis fetched successfully',
    data,
  } satisfies APIResponse<MonthlyAnalysis>
})
