import { portfolioSectionParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id, sectionId } = await getValidatedRouterParams(
    event,
    portfolioSectionParamSchema.parse
  )
  await deleteSection(userScope(event), id, sectionId)

  return { success: true, message: 'Section deleted' } satisfies APIResponse
})
