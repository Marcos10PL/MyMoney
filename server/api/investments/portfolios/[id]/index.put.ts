import { portfolioSchema } from '#shared/schemas'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, portfolioSchema.parse)
  await updatePortfolio(userScope(event), id, body)

  return {
    success: true,
    message: 'Portfolio updated successfully',
  } satisfies APIResponse
})
