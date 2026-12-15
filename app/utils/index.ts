export const returnErrorStatus = (error: unknown) => {
  const err = error as { response?: { status: number } }
  const statusCode = err.response?.status

  return statusCode
}

export const modalCloseAnimation = async () =>
  await new Promise((resolve) => setTimeout(resolve, 190))

export const portfolioGainPercent = (
  p: Pick<Portfolio, 'totalGain' | 'totalCostBasis'>
) => (p.totalCostBasis > 0 ? (p.totalGain / p.totalCostBasis) * 100 : null)
