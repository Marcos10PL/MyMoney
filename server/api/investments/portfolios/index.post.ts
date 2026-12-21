import { portfolioSchema } from '#shared/schemas'

export default defineEventHandler(async (event) => {
  const body = await readValidatedBody(event, portfolioSchema.parse)
  await createPortfolio(userScope(event), body)

  return {
    success: true,
    message: 'Portfolio created successfully',
  } satisfies APIResponse
})
