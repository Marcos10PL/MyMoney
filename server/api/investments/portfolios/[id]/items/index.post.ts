import { addPortfolioItemSchema } from '#shared/schemas'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, addPortfolioItemSchema.parse)
  await addItem(userScope(event), id, body)

  return { success: true, message: 'Item added' } satisfies APIResponse
})
