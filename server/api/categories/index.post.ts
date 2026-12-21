import { categorySchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, categorySchema.parse)
  const data = await createCategory(userScope(event), body)

  return {
    success: true,
    message: 'Category created successfully',
    data,
  } satisfies APIResponse<Category>
})
