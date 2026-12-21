import { portfolioItemParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id, itemId } = await getValidatedRouterParams(
    event,
    portfolioItemParamSchema.parse
  )
  await removeItem(userScope(event), id, itemId)

  return { success: true, message: 'Item removed' } satisfies APIResponse
})
