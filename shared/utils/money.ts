export const roundTo = (value: number, digits = 2) => {
  const factor = 10 ** digits
  const scaled = Number((Math.abs(value) * factor).toPrecision(15))
  return (Math.sign(value) * Math.round(scaled)) / factor || 0
}

export const floorTo = (value: number, digits = 2) => {
  const factor = 10 ** digits
  return Math.floor(Number((value * factor).toPrecision(15))) / factor || 0
}

export const hasMaxDecimals = (value: number, digits = 2) =>
  roundTo(value, digits) === value

export const isZeroAt = (value: number | null | undefined, digits = 2) =>
  value == null || roundTo(value, digits) === 0
