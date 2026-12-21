export default defineEventHandler(async (event) => {
  const data = await listPortfolios(userScope(event))

  return {
    success: true,
    message: 'Portfolios fetched successfully',
    data,
  } satisfies APIResponse<PortfolioListItem[]>
})
