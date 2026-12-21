import type { ApexOptions } from 'apexcharts'

const PALETTES = {
  dark: {
    line: '#a78bfa',
    cost: '#6b6b85',
    marker: '#0f0d1a',
    grid: '#1d1d2b',
    cross: '#3a3456',
    label: '#82829e',
    gain: '#00dc82',
    loss: '#fb7185',
  },
  light: {
    line: '#7c3aed',
    cost: '#98a2b6',
    marker: '#ffffff',
    grid: '#e2e6ee',
    cross: '#c4b5fd',
    label: '#66698e',
    gain: '#007f45',
    loss: '#cf163f',
  },
}

// a label at each month start in the range, at most 8 (every n-th month)
const monthStarts = (from: number, to: number) => {
  const out: number[] = []
  const d = new Date(from)
  d.setDate(1)
  d.setHours(0, 0, 0, 0)
  if (d.getTime() < from) d.setMonth(d.getMonth() + 1)
  for (; d.getTime() <= to; d.setMonth(d.getMonth() + 1)) out.push(d.getTime())
  const step = Math.ceil(out.length / 8)
  return out.filter((_, i) => i % step === 0)
}

// the charts' common look; each chart adds its own series styling
export const useChartTheme = () => {
  const colorMode = useColorMode()
  const { hideAmounts } = storeToRefs(useUiStore())
  const isDark = computed(() => colorMode.value === 'dark')
  const palette = computed(() => PALETTES[isDark.value ? 'dark' : 'light'])

  const money = (v: number) =>
    hideAmounts.value ? '•••••' : formatCurrency(v, { includeZero: true })

  // what a screen reader hears
  const describe = (title: string, values: number[]) =>
    values.length
      ? `${title}: od ${money(values[0]!)} do ${money(values.at(-1)!)}`
      : `${title}: brak danych`

  const baseOptions = (
    type: 'area' | 'line',
    animate: boolean,
    description?: string
  ) =>
    ({
      chart: {
        type,
        accessibility: { description },
        background: 'transparent',
        toolbar: { show: false },
        zoom: { enabled: false },
        animations: { enabled: animate, speed: 400 },
        fontFamily: 'Public Sans, sans-serif',
      },
      theme: { mode: isDark.value ? 'dark' : 'light' },
      dataLabels: { enabled: false },
      grid: {
        borderColor: palette.value.grid,
        strokeDashArray: 4,
        xaxis: { lines: { show: false } },
        yaxis: { lines: { show: true } },
        padding: { left: 0, right: 4, top: 0, bottom: 0 },
      },
    }) satisfies ApexOptions

  // a value over time: the violet line fading down to the axis
  const areaOptions = (
    animate = true,
    description?: string,
    from = 0,
    to = 0
  ) => {
    const base = baseOptions('area', animate, description)
    return {
      ...base,
      chart: { ...base.chart, parentHeightOffset: 0 },
      colors: [palette.value.line],
      stroke: { curve: 'smooth', width: 2.5 },
      fill: {
        type: 'gradient',
        gradient: {
          shadeIntensity: 1,
          opacityFrom: 0.45,
          opacityTo: 0.02,
          stops: [0, 100],
          colorStops: [
            { offset: 0, color: '#8b5cf6', opacity: 0.45 },
            { offset: 100, color: '#8b5cf6', opacity: 0.02 },
          ],
        },
      },
      markers: {
        size: 0,
        strokeColors: palette.value.line,
        strokeWidth: 2,
        colors: [palette.value.marker],
        hover: { size: 5 },
      },
      xaxis: {
        type: 'datetime',
        tooltip: { enabled: false },
        axisBorder: { show: false },
        axisTicks: { show: false },
        crosshairs: {
          show: true,
          stroke: { color: palette.value.cross, width: 1, dashArray: 0 },
        },
        labels: {
          datetimeUTC: false,
          style: { colors: palette.value.label, fontSize: '11px' },
          // Apex's evenly spaced ticks repeat or skip months: they only keep
          // the room, the month annotations below carry the names
          formatter: () => '',
        },
      },
      annotations: {
        xaxis: monthStarts(from, to).map((x) => ({
          x,
          borderColor: 'transparent',
          label: {
            text: new Date(x).toLocaleDateString('pl-PL', {
              month: 'short',
              year: '2-digit',
            }),
            position: 'bottom',
            orientation: 'horizontal',
            offsetY: 22,
            borderWidth: 0,
            style: {
              background: 'transparent',
              color: palette.value.label,
              fontSize: '11px',
              padding: { left: 0, right: 0, top: 0, bottom: 0 },
            },
          },
        })),
      },
      yaxis: { show: false, labels: { formatter: money } },
      legend: { show: false },
    } satisfies ApexOptions
  }

  return {
    isDark,
    palette,
    money,
    hideAmounts,
    describe,
    baseOptions,
    areaOptions,
  }
}
