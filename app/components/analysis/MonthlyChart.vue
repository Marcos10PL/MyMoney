<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'

const { months, loading = false } = defineProps<{
  months: AnalysisMonth[]
  loading?: boolean
}>()

const { isDark, palette, money, hideAmounts, baseOptions } = useChartTheme()

const COLORS = {
  income: '#00a155',
  expense: '#e06a7a',
  saldo: '#8b5cf6',
}
const LEGEND = [
  { label: 'Przychody', color: COLORS.income },
  { label: 'Wydatki', color: COLORS.expense },
  { label: 'Saldo', color: COLORS.saldo },
]

type Step = 'month' | 'quarter' | 'year'
const step = computed<Step>(() =>
  months.length <= 24 ? 'month' : months.length <= 60 ? 'quarter' : 'year'
)

const TITLES: Record<Step, string> = {
  month: 'Miesiąc po miesiącu',
  quarter: 'Kwartał po kwartale',
  year: 'Rok po roku',
}

const ROMAN = ['I', 'II', 'III', 'IV']

// how a month is named in its bucket, for each step
const NAMING: Record<
  Step,
  (
    month: string,
    year: string,
    q: number
  ) => Pick<Bucket, 'key' | 'short' | 'long'>
> = {
  month: (month) => ({
    key: month,
    short: formatMonth(month, { short: true }),
    long: formatMonth(month),
  }),
  quarter: (_, year, q) => ({
    key: `${year}-Q${q}`,
    short: `${ROMAN[q]} kw. ${year.slice(2)}`,
    long: `${ROMAN[q]} kwartał ${year}`,
  }),
  year: (_, year) => ({ key: year, short: year, long: year }),
}

type Bucket = {
  key: string
  short: string
  long: string
  income: number
  expense: number
  saldo: number
  adjustments: number
  count: number
  current: boolean
}

const buckets = computed<Bucket[]>(() => {
  const list: Bucket[] = []
  for (const m of months) {
    const year = m.month.slice(0, 4)
    const q = Math.floor((Number(m.month.slice(5, 7)) - 1) / 3)
    const name = NAMING[step.value](m.month, year, q)
    let b = list.at(-1)
    if (b?.key !== name.key) {
      b = {
        ...name,
        income: 0,
        expense: 0,
        saldo: 0,
        adjustments: 0,
        count: 0,
        current: false,
      }
      list.push(b)
    }
    b.income += m.income
    b.expense += m.expense
    b.saldo += m.saldo
    b.adjustments += m.adjustments
    b.count++
    b.current ||= m.current
  }
  return list
})

const series = computed(() => [
  { name: 'Przychody', type: 'bar', data: buckets.value.map((b) => b.income) },
  { name: 'Wydatki', type: 'bar', data: buckets.value.map((b) => b.expense) },
  { name: 'Saldo', type: 'line', data: buckets.value.map((b) => b.saldo) },
])

const tipRow = (color: string, label: string, value: number) =>
  `<div style="display:flex;align-items:center;gap:6px;justify-content:space-between">` +
  `<span style="display:flex;align-items:center;gap:6px"><span style="width:8px;height:8px;border-radius:2px;background:${color}"></span>${label}</span>` +
  `<strong style="display:inline">${money(value)}</strong></div>`

const tipFoot = (label: string, text: string) =>
  `<div style="border-top:1px solid var(--ui-border);padding-top:4px;display:flex;justify-content:space-between;gap:6px">` +
  `<span>${label}</span><strong style="display:inline">${text}</strong></div>`

const chartOptions = computed<ApexOptions>(() => ({
  ...baseOptions(
    'line',
    true,
    'Przychody, wydatki i saldo w kolejnych miesiącach; liczby w tabeli poniżej'
  ),
  colors: [COLORS.income, COLORS.expense, COLORS.saldo],
  plotOptions: {
    bar: {
      columnWidth: buckets.value.length > 12 ? '75%' : '55%',
      borderRadius: 4,
      borderRadiusApplication: 'end',
    },
  },
  stroke: {
    width: [2, 2, 2.5],
    colors: ['transparent', 'transparent', COLORS.saldo],
    curve: 'straight',
  },
  markers: {
    size: [0, 0, 4],
    strokeWidth: 2,
    strokeColors: palette.value.marker,
    hover: { sizeOffset: 2 },
  },
  grid: {
    ...baseOptions('line', true).grid,
    padding: { left: 4, right: 8, top: 0, bottom: 0 },
  },
  xaxis: {
    categories: buckets.value.map((b) => b.short + (b.current ? '*' : '')),
    axisBorder: { show: false },
    axisTicks: { show: false },
    tooltip: { enabled: false },
    labels: {
      style: { colors: palette.value.label, fontSize: '11px' },
      hideOverlappingLabels: true,
    },
  },
  yaxis: {
    labels: {
      show: !hideAmounts.value,
      style: { colors: palette.value.label, fontSize: '11px' },
      formatter: (v: number) =>
        hideAmounts.value ? '•••••' : formatCompact(v),
    },
  },
  // the legend sits below the chart, as on the other charts
  legend: { show: false },
  // saldo below zero: the zero line makes the dip readable
  annotations: {
    yaxis: [{ y: 0, borderColor: palette.value.cross, strokeDashArray: 0 }],
  },
  tooltip: {
    shared: true,
    intersect: false,
    theme: isDark.value ? 'dark' : 'light',
    custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
      const b = buckets.value[dataPointIndex]
      if (!b) return ''
      // a quarter or a year: sums, plus what that makes per month
      const perMonth =
        step.value === 'month'
          ? ''
          : tipFoot(
              `Śr. saldo / mies. (${b.count} mies.)`,
              money(b.saldo / b.count)
            )
      // not a flow, so no bar: only noted, where there is one
      const adjustments = roundTo(b.adjustments)
        ? tipFoot('Korekty', plusSign(b.adjustments) + money(b.adjustments))
        : ''
      return (
        `<div class="mm-chart-tip" style="min-width:200px;display:flex;flex-direction:column;gap:4px">` +
        `<div>${b.long}${b.current ? ' (w trakcie)' : ''}</div>` +
        tipRow(COLORS.income, 'Przychody', b.income) +
        tipRow(COLORS.expense, 'Wydatki', b.expense) +
        tipRow(COLORS.saldo, 'Saldo', b.saldo) +
        perMonth +
        adjustments +
        `</div>`
      )
    },
  },
}))
</script>

<template>
  <UiPanel :title="TITLES[step]">
    <div class="h-72 -mx-1">
      <ClientOnly>
        <UiSkeleton v-if="loading" class="h-full w-full rounded-xl" />
        <apexchart
          v-else
          type="line"
          height="100%"
          :options="chartOptions"
          :series="series"
        />
        <template #fallback>
          <UiSkeleton class="h-full w-full rounded-xl" />
        </template>
      </ClientOnly>
    </div>

    <ul class="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-caption text-muted">
      <li
        v-for="item in LEGEND"
        :key="item.label"
        class="flex items-center gap-1.5"
      >
        <span class="size-2 rounded-full" :style="{ background: item.color }" />
        {{ item.label }}
      </li>
    </ul>
  </UiPanel>
</template>
