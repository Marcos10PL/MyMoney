import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const data = await portfolioPerformance(userScope(event), id)

  return {
    success: true,
    message: 'Portfolio performance fetched successfully',
    data,
  } satisfies APIResponse<PortfolioPerformance>
})
