export default defineEventHandler(async (event) => {
  const data = await listCategories(userScope(event))

  return {
    success: true,
    message: 'Categories fetched successfully',
    data,
  } satisfies APIResponse<Category[]>
})
