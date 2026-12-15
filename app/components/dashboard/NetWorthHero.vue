<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'

const { stats, loading } = defineProps<{
  stats?: DashboardStats | null
  loading?: boolean
}>()

const { hideAmounts } = storeToRefs(useUiStore())

const totals = computed(() => stats?.totals)

const hadDebtors = useLocalStorage('mm-dashboard-has-debtors', false)
watch(
  () => stats?.debtors.length,
  (n) => {
    if (n !== undefined) hadDebtors.value = n > 0
  }
)
const { openDebtors } = useModals()

const netWorthParts = computed(() => {
  const formatted = formatCurrency(totals.value?.netWorth ?? 0, {
    includeZero: true,
    fractionDigits: 2,
  })
  const idx = formatted.lastIndexOf(',')
  return idx === -1
    ? { int: formatted, rest: '' }
    : { int: formatted.slice(0, idx), rest: formatted.slice(idx) }
})

const composition = computed(() => {
  const accounts = totals.value?.balance ?? 0
  const investments = totals.value?.totalInvestmentValue ?? 0
  const sum = Math.max(accounts, 0) + Math.max(investments, 0)
  const pct = (v: number) =>
    sum > 0 ? Math.round((Math.max(v, 0) / sum) * 100) : 0
  return [
    {
      label: 'Konta',
      value: accounts,
      percent: pct(accounts),
      color: 'bg-mm-violet-light',
      dot: 'bg-mm-violet',
    },
    {
      label: 'Inwestycje',
      value: investments,
      percent: pct(investments),
      color: 'bg-mm-cyan',
      dot: 'bg-mm-cyan',
    },
  ]
})

const monthChanges = computed(() => {
  const history = stats?.netWorthHistory ?? []
  if (!history.length) return []
  const now = new Date()
  const iso = (d: Date) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-01`
  const thisStart = iso(now)
  const prevStart = iso(new Date(now.getFullYear(), now.getMonth() - 1, 1))
  // value at the end of the day before `start`; null = no data
  const valueBefore = (start: string) =>
    history.filter((p) => p.date < start).at(-1)?.value ?? null

  const endOfPrev = valueBefore(thisStart)
  const startOfPrev = valueBefore(prevStart)
  return [
    {
      label: 'Ten miesiąc',
      value: (totals.value?.netWorth ?? 0) - (endOfPrev ?? 0),
    },
    {
      label: 'Poprzedni miesiąc',
      value: endOfPrev == null ? null : endOfPrev - (startOfPrev ?? 0),
    },
  ]
})

const RANGES = [
  { label: '3M', months: 3 },
  { label: '6M', months: 6 },
  { label: '1R', months: 12 },
  { label: '3L', months: 36 },
  { label: 'Max', months: null },
] as const

const range = ref<(typeof RANGES)[number]['label']>('3M')

const series = computed(() => {
  const history = stats?.netWorthHistory ?? []
  const months = RANGES.find((r) => r.label === range.value)?.months
  let points = history
  if (months) {
    const from = new Date()
    const day = from.getDate()
    from.setDate(1)
    from.setMonth(from.getMonth() - months)
    const lastDay = new Date(
      from.getFullYear(),
      from.getMonth() + 1,
      0
    ).getDate()
    from.setDate(Math.min(day, lastDay))
    const fromIso = toIsoDay(from)
    const inRange = history.filter((p) => p.date >= fromIso)

    const before = history.filter((p) => p.date < fromIso).at(-1)
    points = before ? [{ ...before, date: fromIso }, ...inRange] : inRange
  }
  return [
    {
      name: 'Majątek netto',
      data: points.map((p) => ({ x: new Date(p.date).getTime(), y: p.value })),
    },
  ]
})

const hasChartData = computed(() => (series.value[0]?.data.length ?? 0) > 1)

const monthLabel = (ts: number, withYear = false) =>
  new Date(ts).toLocaleDateString('pl-PL', {
    month: withYear ? 'long' : 'short',
    ...(withYear && { year: 'numeric' }),
  })

const colorMode = useColorMode()
const isDark = computed(() => colorMode.value === 'dark')

const palette = computed(() =>
  isDark.value
    ? {
        line: '#a78bfa',
        marker: '#0f0d1a',
        grid: '#1d1d2b',
        cross: '#3a3456',
        label: '#5f5f78',
      }
    : {
        line: '#7c3aed',
        marker: '#ffffff',
        grid: '#e2e6ee',
        cross: '#c4b5fd',
        label: '#98a2b6',
      }
)

const chartOptions = computed<ApexOptions>(() => ({
  chart: {
    type: 'area',
    background: 'transparent',
    toolbar: { show: false },
    zoom: { enabled: false },
    animations: { enabled: true, speed: 400 },
    parentHeightOffset: 0,
    fontFamily: 'Public Sans, sans-serif',
  },
  theme: { mode: isDark.value ? 'dark' : 'light' },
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
  dataLabels: { enabled: false },
  markers: {
    size: 0,
    strokeColors: palette.value.line,
    strokeWidth: 2,
    colors: [palette.value.marker],
    hover: { size: 5 },
  },
  grid: {
    borderColor: palette.value.grid,
    strokeDashArray: 4,
    xaxis: { lines: { show: false } },
    yaxis: { lines: { show: true } },
    padding: { left: 0, right: 4, top: 0, bottom: 0 },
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
      style: { colors: palette.value.label, fontSize: '11px' },
      formatter: (value: string) => monthLabel(Number(value)),
    },
  },
  yaxis: { show: false },
  legend: { show: false },
  tooltip: {
    theme: isDark.value ? 'dark' : 'light',
    custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
      const point = series.value[0]?.data[dataPointIndex]
      if (!point) return ''
      const value = hideAmounts.value
        ? '•••••'
        : formatCurrency(point.y, { includeZero: true })
      return `<div class="mm-chart-tip"><div>${monthLabel(point.x, true)}</div><strong>${value}</strong></div>`
    },
  },
}))
</script>

<template>
  <section
    class="@container rounded-2xl bg-mm-hero ring ring-mm-hero-border shadow-mm"
  >
    <div
      class="p-5 @2xl:p-7 grid gap-6 @3xl:grid-cols-[minmax(0,1fr)_280px] @3xl:gap-7"
    >
      <div class="min-w-0 flex flex-col">
        <div class="flex flex-wrap items-start justify-between gap-4">
          <div class="min-w-0">
            <p class="mm-label text-mm-violet-light!">Majątek netto</p>

            <!-- = number height: 2.5/3.5rem × 1.1 line-height -->
            <USkeleton
              v-if="loading"
              class="h-11 @lg:h-[3.85rem] w-80 max-w-full mt-1 rounded-xl"
            />
            <p
              v-else-if="hideAmounts"
              class="mt-1 h-11 @lg:h-[3.85rem] w-80 max-w-full rounded-xl bg-accented"
            />
            <p
              v-else
              class="mt-1 text-[2.5rem] @lg:text-[3.5rem] leading-[1.1] font-extrabold tracking-tight text-highlighted tabular-nums"
            >
              {{ netWorthParts.int
              }}<span class="text-dimmed">{{ netWorthParts.rest }}</span>
            </p>

            <p v-if="totals?.owed" class="mt-2 text-sm text-muted">
              <UiAmount :value="(totals?.netWorth ?? 0) + totals.owed" />
              po zwrocie pożyczek
            </p>
          </div>

          <UTabs
            v-model="range"
            :items="RANGES.map((r) => ({ label: r.label, value: r.label }))"
            :content="false"
            size="xs"
            aria-label="Zakres wykresu"
          />
        </div>

        <div class="mt-4 h-56 -mx-1">
          <ClientOnly>
            <USkeleton v-if="loading" class="h-full w-full rounded-xl" />
            <apexchart
              v-else-if="hasChartData"
              type="area"
              height="100%"
              :options="chartOptions"
              :series="series"
            />
            <div
              v-else
              class="h-full flex items-center justify-center text-sm text-dimmed rounded-xl border border-dashed border-default"
            >
              Brak danych w tym okresie
            </div>
            <template #fallback>
              <USkeleton class="h-full w-full rounded-xl" />
            </template>
          </ClientOnly>
        </div>
      </div>

      <div
        class="flex flex-col gap-3 @3xl:border-l @3xl:border-default @3xl:pl-7"
      >
        <p class="mm-label">Z czego się składa</p>

        <div
          v-for="item in composition"
          :key="item.label"
          class="rounded-xl mm-inset px-4 py-3"
        >
          <div class="flex items-center justify-between text-[13px] text-muted">
            <span class="flex items-center gap-2">
              <span class="size-2 rounded-full" :class="item.dot" />
              {{ item.label }}
            </span>
            <span v-if="!loading" class="tabular-nums"
              >{{ item.percent }}%</span
            >
          </div>
          <USkeleton v-if="loading" class="h-8 w-40 mt-1 rounded-lg" />
          <p v-else class="text-2xl font-bold text-highlighted mt-1">
            <UiAmount :value="item.value" :options="{ includeZero: true }" />
          </p>
          <div class="mt-2.5 h-1 rounded-full bg-accented overflow-hidden">
            <div
              class="h-full rounded-full transition-[width] duration-500"
              :class="item.color"
              :style="{ width: `${item.percent}%` }"
            />
          </div>
        </div>

        <USkeleton v-if="loading && hadDebtors" class="h-11 rounded-xl" />
        <button
          v-else-if="stats?.debtors.length"
          type="button"
          class="flex items-center justify-between rounded-xl ring ring-warning/40 bg-warning/10 px-4 py-3 text-sm text-amber-700 dark:text-warning hover:bg-warning/15 transition-colors cursor-pointer"
          @click="
            openDebtors({
              debtors: stats.debtors,
              totalOwed: totals?.owed ?? 0,
            })
          "
        >
          <span>Do odzyskania ({{ stats.debtors.length }})</span>
          <span class="font-bold"><UiAmount :value="totals?.owed" /></span>
        </button>

        <div class="flex flex-col gap-2">
          <template v-if="loading">
            <USkeleton v-for="i in 2" :key="i" class="h-11 rounded-xl" />
          </template>
          <div
            v-for="m in monthChanges"
            :key="m.label"
            class="rounded-xl mm-inset px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <p class="text-[13px] text-muted">{{ m.label }}</p>
            <p
              class="font-bold tabular-nums whitespace-nowrap"
              :class="m.value == null ? 'text-dimmed' : trendClass(m.value, 0)"
            >
              <template v-if="m.value == null">—</template>
              <template v-else>
                <UiAmount
                  :value="m.value"
                  :compact="Math.abs(m.value) >= 1000"
                  :options="{
                    includeZero: true,
                    fractionDigits: 0,
                    signed: true,
                  }"
                />
              </template>
            </p>
          </div>
        </div>
      </div>
    </div>
  </section>
</template>

<style>
.mm-chart-tip {
  padding: 6px 10px;
  font-size: 11px;
  line-height: 1.3;
  color: var(--ui-text-muted);
  background: var(--ui-bg-elevated);
  border: 1px solid var(--mm-hero-border);
  border-radius: 8px;
}
.mm-chart-tip strong {
  display: block;
  font-size: 13px;
  color: var(--ui-text-highlighted);
  font-variant-numeric: tabular-nums;
}
.apexcharts-tooltip.apexcharts-theme-dark,
.apexcharts-tooltip.apexcharts-theme-light {
  background: transparent !important;
  border: 0 !important;
  box-shadow: none !important;
}
</style>
