import {
  categoryDeleteQuerySchema,
  idParamSchema,
} from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id } = await getValidatedRouterParams(event, idParamSchema.parse)
  const { moveTo } = await getValidatedQuery(
    event,
    categoryDeleteQuerySchema.parse
  )
  await deleteCategory(userScope(event), id, moveTo)

  return {
    success: true,
    message: 'Category deleted successfully',
  } satisfies APIResponse
})
