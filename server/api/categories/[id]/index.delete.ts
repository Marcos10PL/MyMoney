import {
  categoryDeleteQuerySchema,
  idParamSchema,
} from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const query = await getValidatedQuery(event, categoryDeleteQuerySchema.parse)
  await deleteCategory(userScope(event), id, query)

  return {
    success: true,
    message: 'Category deleted successfully',
  } satisfies APIResponse
})
