<script setup lang="ts">
import {
  type CalendarDate,
  endOfMonth,
  parseDate,
  startOfMonth,
  today,
} from '@internationalized/date'

useHead({ title: 'Analiza' })

const route = useRoute()
const router = useRouter()

const now = today(APP_TIMEZONE)
const currentKey = monthKey(now)
const thisMonth = startOfMonth(now)

const DEFAULT_PERIOD: Period = {
  from: monthKey(thisMonth.subtract({ months: 2 })),
  to: currentKey,
}

const validMonth = (v: unknown) =>
  typeof v === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(v) && v <= currentKey
    ? v
    : undefined

const period = computed<Period>({
  get: () => {
    if (route.query.range === RANGE_ALL) return {}
    const from = validMonth(route.query.from)
    const to = validMonth(route.query.to)
    return from && to && from <= to ? { from, to } : DEFAULT_PERIOD
  },
  set: ({ from, to }) => {
    const isDefault = from === DEFAULT_PERIOD.from && to === DEFAULT_PERIOD.to
    router.replace({
      query: {
        ...route.query,
        range: !from && !to ? RANGE_ALL : undefined,
        from: isDefault ? undefined : from,
        to: isDefault ? undefined : to,
      },
    })
  },
})

const { data, loading, refresh } = usePageData(
  'analysis',
  (fetch) =>
    fetch<APIResponse<MonthlyAnalysis>>('/api/analysis').then((r) => r.data),
  'Nie udało się pobrać analizy'
)

const firstMonth = computed(() => data.value?.months[0]?.month)

// nothing before the first transaction: no point averaging over those
const buildMonths = (start: CalendarDate, last: CalendarDate) => {
  const first = firstMonth.value
  if (!first) return []
  const firstDay = parseDate(`${first}-01`)
  if (start.compare(firstDay) < 0) start = firstDay

  const flows = new Map(data.value!.months.map((r) => [r.month, r]))
  const wealth = new Map(data.value!.wealth.map((r) => [r.month, r]))
  const list: AnalysisMonth[] = []
  for (let d = start; d.compare(last) <= 0; d = d.add({ months: 1 })) {
    const key = monthKey(d)
    const { income = 0, expense = 0 } = flows.get(key) ?? {}
    const saldo = income - expense
    const end = endOfMonth(d)
    list.push({
      month: key,
      income,
      expense,
      saldo,
      wealth: wealth.get(key)?.change ?? 0,
      adjustments: wealth.get(key)?.adjustments ?? 0,
      rate: savingsRate(income, expense),
      current: key === currentKey,
      from: d.toString(),
      to: (end.compare(now) > 0 ? now : end).toString(),
    })
  }
  return list
}

const range = computed(() => {
  const first = firstMonth.value
  const start = period.value.from
    ? parseDate(`${period.value.from}-01`)
    : first
      ? parseDate(`${first}-01`)
      : thisMonth
  const last = period.value.to ? parseDate(`${period.value.to}-01`) : thisMonth
  return { start, last }
})

const months = computed(() => buildMonths(range.value.start, range.value.last))

const averageOf = (list: AnalysisMonth[]): AnalysisAverages => {
  const n = list.length || 1
  const sum = (pick: (m: AnalysisMonth) => number) => sumBy(list, pick)
  const income = sum((m) => m.income)
  const expense = sum((m) => m.expense)
  return {
    income: income / n,
    expense: expense / n,
    saldo: (income - expense) / n,
    wealth: sum((m) => m.wealth) / n,
    adjustments: sum((m) => m.adjustments) / n,
    rate: savingsRate(income, expense),
  }
}

// every picked month counts, the running one too if it was picked
const averages = computed(() => averageOf(months.value))
const rangeLabel = (list: AnalysisMonth[]) => {
  const first = list[0]?.month
  const last = list.at(-1)?.month
  if (!first || !last) return ''
  if (first === last) return formatMonth(first)
  const sameYear = first.slice(0, 4) === last.slice(0, 4)
  const short = (key: string) => formatMonth(key, { short: true }).split(' ')[0]
  return sameYear
    ? `${short(first)} – ${short(last)} ${last.slice(0, 4)}`
    : `${formatMonth(first, { short: true })} – ${formatMonth(last, { short: true })}`
}
const basisLabel = computed(() => rangeLabel(months.value))

const tiles = computed(() => {
  const a = averages.value
  const saved = a.saldo >= 0
  return [
    {
      label: 'Śr. przychody / mies.',
      value: a.income,
      icon: 'i-lucide-arrow-down-left',
      box: 'bg-mm-gain/10 text-mm-gain',
      text: 'text-mm-gain',
    },
    {
      label: 'Śr. wydatki / mies.',
      value: a.expense,
      icon: 'i-lucide-arrow-up-right',
      box: 'bg-mm-loss/10 text-mm-loss',
      text: 'text-mm-loss',
    },
    {
      label: saved ? 'Śr. odkładasz / mies.' : 'Śr. dokładasz / mies.',
      value: a.saldo,
      signed: true,
      icon: 'i-lucide-piggy-bank',
      box: 'bg-mm-violet/10 text-mm-violet-light',
      text: netClass(a.saldo),
    },
    {
      label: 'Śr. przyrost majątku / mies.',
      value: a.wealth,
      signed: true,
      icon: 'i-lucide-landmark',
      box: 'bg-mm-cyan/10 text-mm-cyan',
      text: netClass(a.wealth),
    },
    {
      label: 'Stopa oszczędności',
      percent: a.rate,
      icon: 'i-lucide-percent',
      box: 'bg-mm-violet/10 text-mm-violet-light',
      text: (a.rate ?? 0) < 0 ? 'text-mm-loss' : 'text-highlighted',
    },
  ]
})

const inMonths = (list: AnalysisMonth[]) => {
  const keys = new Set(list.map((m) => m.month))
  return (data.value?.categories ?? []).filter((c) => keys.has(c.month))
}
const categoryStats = computed(() => {
  const n = months.value.length || 1
  const pick = (type: AppCategoryType) => {
    const totals = new Map<string, Omit<CategoryStat, 'percent'>>()
    for (const c of inMonths(months.value)) {
      if (c.type !== type) continue
      const entry = totals.get(c.id) ?? {
        categoryId: c.id,
        name: c.name,
        total: 0,
      }
      entry.total += c.total / n
      totals.set(c.id, entry)
    }
    const list = [...totals.values()]
    return categoryShares(
      list,
      sumBy(list, (c) => c.total)
    )
  }
  return {
    expense: pick(CATEGORY_TYPES.EXPENSE),
    income: pick(CATEGORY_TYPES.INCOME),
  }
})

const openCategory = (categoryId: string) =>
  navigateTo(transactionsLink({ period: periodDays.value, categoryId }))

const periodDays = computed(() => ({
  from: months.value[0]?.from,
  to: months.value.at(-1)?.to,
}))

// known before the data: the placeholder gets as many rows
const expectedMonths = computed(() => {
  const { from, to } = period.value
  if (!from || !to) return 6
  return Math.min(monthCount(from, to), 24)
})
const noData = computed(() => !loading.value && !data.value?.months.length)
const emptyPeriod = computed(
  () => !loading.value && !noData.value && !months.value.length
)
const { addTransaction } = useModals()
</script>

<template>
  <div>
    <SubHeader title="Analiza">
      <template #center>
        <AnalysisMonthRangePicker v-model="period" />
      </template>
    </SubHeader>

    <UiAddTile
      v-if="noData"
      label="Dodaj pierwszą transakcję"
      class="w-full min-h-40"
      @click="addTransaction"
    />

    <p
      v-else-if="emptyPeriod"
      class="py-16 text-center text-sm text-dimmed rounded-2xl border border-dashed border-default"
    >
      Brak danych w tym okresie
    </p>

    <div v-else class="space-y-4">
      <!-- the range label comes with the data: the row keeps its height -->
      <div class="flex items-center gap-1 min-h-4.5">
        <h2 class="mm-label">Średnio na miesiąc</h2>
        <span v-if="basisLabel" class="text-caption text-dimmed">
          · {{ basisLabel }}
        </span>
      </div>

      <UiStatSlider class="@lg/main:hidden" :stats="tiles" :loading="loading" />

      <div
        class="hidden @lg/main:grid @lg/main:grid-cols-2 @4xl/main:grid-cols-6 @7xl/main:grid-cols-5 gap-3"
      >
        <!-- 5 tiles: on 2 columns the last spans the row, on 3 the last two share it -->
        <UCard
          v-for="(tile, i) in tiles"
          :key="tile.label"
          :class="[
            i < 3 ? '@4xl/main:col-span-2' : '@4xl/main:col-span-3',
            i === tiles.length - 1 && '@lg/main:col-span-2',
            '@7xl/main:col-span-1',
          ]"
          :ui="{ body: '@container p-4 sm:p-4 flex items-center gap-3.5' }"
        >
          <span
            class="size-10 rounded-xl flex items-center justify-center shrink-0"
            :class="tile.box"
          >
            <UIcon :name="tile.icon" class="size-5" />
          </span>
          <div class="min-w-0 flex-1">
            <p class="mm-label truncate">{{ tile.label }}</p>
            <UiSkeletonText
              v-if="loading"
              class="text-lg @[15rem]:text-xl font-bold leading-7"
              width="w-32"
            />
            <p
              v-else
              class="text-lg @[15rem]:text-xl font-bold leading-7 truncate tabular-nums"
              :class="tile.text"
            >
              <template v-if="'percent' in tile">
                {{ formatWholePercent(tile.percent) }}
              </template>
              <UiAmount
                v-else
                :value="tile.value"
                :options="{ includeZero: true, signed: tile.signed }"
              />
            </p>
          </div>
        </UCard>
      </div>

      <AnalysisMonthlyChart :months="months" :loading="loading" />

      <div class="grid grid-cols-1 @5xl/main:grid-cols-12 gap-4">
        <DashboardSpending
          class="@5xl/main:col-span-7"
          :expense="categoryStats.expense"
          :income="categoryStats.income"
          :loading="loading"
          :add-tile="false"
          :can-add="false"
          :limit="9"
          selectable
          select-hint="Pokaż transakcje"
          suffix="/ mies."
          @select="openCategory"
        />
        <AnalysisTopExpenses
          class="@5xl/main:col-span-5"
          :from="periodDays.from"
          :to="periodDays.to"
          @changed="refresh()"
        />
      </div>

      <AnalysisMonthlyTable
        :skeleton-count="expectedMonths"
        :months="months"
        :averages="averages"
        :loading="loading"
      />
    </div>
  </div>
</template>
