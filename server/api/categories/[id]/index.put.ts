import { categorySchema } from '#shared/schemas'
import { idParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const body = await readValidatedBody(event, categorySchema.parse)
  const data = await updateCategory(userScope(event), id, body)

  return {
    success: true,
    message: 'Category updated successfully',
    data,
  } satisfies APIResponse<Category>
})
