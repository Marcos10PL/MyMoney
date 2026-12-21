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

const { isDark, money, describe, areaOptions } = useChartTheme()

const chartOptions = computed<ApexOptions>(() => ({
  ...areaOptions(
    (ts) => monthLabel(ts),
    true,
    describe(
      'Majątek netto',
      (series.value[0]?.data ?? []).map((p) => p.y)
    )
  ),
  tooltip: {
    theme: isDark.value ? 'dark' : 'light',
    custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
      const point = series.value[0]?.data[dataPointIndex]
      if (!point) return ''
      return `<div class="mm-chart-tip"><div>${monthLabel(point.x, true)}</div><strong>${money(point.y)}</strong></div>`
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
            <UiSkeleton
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
              w tym <UiAmount :value="totals.owed" /> do odzyskania
            </p>
          </div>

          <UTabs
            v-model="range"
            :items="RANGES.map((r) => ({ label: r.label, value: r.label }))"
            :content="false"
            size="xs"
            class="w-full @lg:w-auto"
            aria-label="Zakres wykresu"
          />
        </div>

        <div class="mt-4 h-56 -mx-1">
          <ClientOnly>
            <UiSkeleton v-if="loading" class="h-full w-full rounded-xl" />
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
              <UiSkeleton class="h-full w-full rounded-xl" />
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
          <UiSkeletonText
            v-if="loading"
            class="text-2xl font-bold mt-1"
            width="w-40"
            inset
          />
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

        <UiSkeleton v-if="loading && hadDebtors" class="h-11 rounded-xl" />
        <DashboardDebtorsButton
          v-else-if="stats?.debtors.length"
          :debtors="stats.debtors"
        />

        <div class="flex flex-col gap-2">
          <template v-if="loading">
            <UiSkeleton v-for="i in 2" :key="i" class="h-11 rounded-xl" />
          </template>
          <div
            v-for="m in monthChanges"
            :key="m.label"
            class="rounded-xl mm-inset px-4 py-2.5 flex items-center justify-between gap-3"
          >
            <p class="text-[13px] text-muted">{{ m.label }}</p>
            <p
              class="font-bold tabular-nums whitespace-nowrap"
              :class="m.value == null ? 'text-dimmed' : netClass(m.value, 0)"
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
