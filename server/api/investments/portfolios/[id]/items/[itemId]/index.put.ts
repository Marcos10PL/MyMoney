import { updatePortfolioItemSchema } from '#shared/schemas'
import { portfolioItemParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id, itemId } = await getValidatedRouterParams(
    event,
    portfolioItemParamSchema.parse
  )
  const body = await readValidatedBody(event, updatePortfolioItemSchema.parse)
  await updateItem(userScope(event), id, itemId, body)

  return { success: true, message: 'Item updated' } satisfies APIResponse
})
