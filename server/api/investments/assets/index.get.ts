export default defineEventHandler(async (event) => {
  const data = await listAssets(userScope(event))

  return {
    success: true,
    message: 'Assets fetched successfully',
    data,
  } satisfies APIResponse<Asset[]>
})
