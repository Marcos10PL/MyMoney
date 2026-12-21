import { portfolioSectionSchema } from '#shared/schemas'
import { portfolioSectionParamSchema } from '~~/server/schema/query'

export default defineEventHandler(async (event) => {
  const { id, sectionId } = await getValidatedRouterParams(
    event,
    portfolioSectionParamSchema.parse
  )
  const body = await readValidatedBody(event, portfolioSectionSchema.parse)
  await updateSection(userScope(event), id, sectionId, body)

  return { success: true, message: 'Section updated' } satisfies APIResponse
})
