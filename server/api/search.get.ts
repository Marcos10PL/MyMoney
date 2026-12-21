import { globalSearchQuerySchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { q } = await getValidatedQuery(event, globalSearchQuerySchema.parse)
  const data = await searchAll(userScope(event), q)

  return {
    success: true,
    message: 'Search results fetched successfully',
    data,
  } satisfies APIResponse<SearchResults>
})
