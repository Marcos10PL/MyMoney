<script setup lang="ts">
import type { TableColumn, TableRow } from '@nuxt/ui'

const {
  months,
  averages,
  loading = false,
  skeletonCount = 6,
} = defineProps<{
  months: AnalysisMonth[]
  averages: AnalysisAverages
  loading?: boolean
  skeletonCount?: number
}>()

const rows = computed(() => [...months].reverse())

const byYear = computed(() => months.length > 24)

type YearRow = {
  year: string
  income: number
  expense: number
  saldo: number
  wealth: number
  adjustments: number
  rate: number | null
  current: boolean
  months: AnalysisMonth[]
}

const years = computed<YearRow[]>(() => {
  const list: YearRow[] = []
  for (const m of rows.value) {
    const year = m.month.slice(0, 4)
    let y = list.at(-1)
    if (y?.year !== year) {
      y = {
        year,
        income: 0,
        expense: 0,
        saldo: 0,
        wealth: 0,
        adjustments: 0,
        rate: null,
        current: false,
        months: [],
      }
      list.push(y)
    }
    y.income += m.income
    y.expense += m.expense
    y.saldo += m.saldo
    y.wealth += m.wealth
    y.adjustments += m.adjustments
    y.current ||= m.current
    y.months.push(m)
  }
  for (const y of list) y.rate = savingsRate(y.income, y.expense)
  return list
})

type Row = {
  id: string
  label: string
  income: number
  expense: number
  saldo: number
  wealth: number
  adjustments: number
  rate: number | null
  current: boolean
  month?: AnalysisMonth
  months?: Row[]
}
const monthRow = (m: AnalysisMonth): Row => ({
  ...m,
  id: m.month,
  label: formatMonth(m.month),
  month: m,
})
const data = computed<Row[]>(() =>
  byYear.value
    ? years.value.map((y) => ({
        ...y,
        id: y.year,
        label: y.year,
        months: y.months.map(monthRow),
      }))
    : rows.value.map(monthRow)
)

const expanded = ref<Record<string, boolean>>({})
watch(
  () => years.value[0]?.year,
  (newest) => {
    expanded.value = newest ? { [newest]: true } : {}
  },
  { immediate: true }
)

const right = { th: 'text-right', td: 'text-right' }
const columns: TableColumn<Row>[] = [
  {
    id: 'label',
    header: 'Miesiąc',
    meta: {
      class: {
        td: ({ row }: { row: { depth: number } }) =>
          row.depth ? 'ps-11! whitespace-nowrap' : 'whitespace-nowrap',
      },
    },
  },
  { id: 'income', header: 'Przychody', meta: { class: right } },
  { id: 'expense', header: 'Wydatki', meta: { class: right } },
  { id: 'saldo', header: 'Saldo', meta: { class: right } },
  { id: 'invest', header: 'Wynik inwestycji', meta: { class: right } },
  { id: 'wealth', header: 'Zmiana majątku', meta: { class: right } },
  {
    id: 'rate',
    header: 'Odłożone',
    meta: { class: { th: 'text-right w-28', td: 'text-right text-muted' } },
  },
]

const onSelect = (_e: Event, row: TableRow<Row>) => {
  if (loading) return
  if (row.original.months) row.toggleExpanded()
  else if (row.original.month) navigateTo(monthLink(row.original.month))
}

const SKELETON_CELLS = { label: 'w-28', rate: 'w-10' }

const footCell = 'px-4 py-3 first:ps-5 last:pe-5 text-sm'

type Change = { saldo: number; wealth: number; adjustments: number }

// a reconcile is neither saved nor earned
const invest = (x: Change) => x.wealth - x.saldo - x.adjustments

const totals = computed(() => {
  const sum = (pick: (m: AnalysisMonth) => number) => sumBy(months, pick)
  return {
    income: sum((m) => m.income),
    expense: sum((m) => m.expense),
    saldo: sum((m) => m.saldo),
    wealth: sum((m) => m.wealth),
    adjustments: sum((m) => m.adjustments),
  }
})

const pick = (x: Change, key: 'saldo' | 'invest' | 'wealth') =>
  key === 'invest' ? invest(x) : x[key]

// a total of one month would only repeat it
const foot = computed(() => [
  ...((loading ? skeletonCount : months.length) > 1
    ? [{ label: 'Razem', ...totals.value }]
    : []),
  { label: 'Średnio', ...averages },
])

const monthLink = (m: AnalysisMonth) =>
  transactionsLink({ period: { from: m.from, to: m.to } })
</script>

<template>
  <UiPanel title="Zestawienie">
    <div class="-mx-5">
      <UiTable
        v-model:expanded="expanded"
        :data="data"
        :columns="columns"
        :skeleton="loading"
        :skeleton-rows="skeletonCount"
        :skeleton-cells="SKELETON_CELLS"
        :get-sub-rows="(r: Row) => r.months"
        :get-row-id="(r: Row) => r.id"
        :meta="{
          class: {
            tr: (row: TableRow<Row>) =>
              row.original.months ? 'bg-mm-inset/50' : '',
          },
        }"
        :ui="{ base: 'min-w-208' }"
        @select="onSelect"
      >
        <template #label-cell="{ row }">
          <span
            v-if="row.original.months"
            class="flex items-center gap-1.5 font-semibold text-highlighted"
          >
            <UIcon
              name="i-lucide-chevron-right"
              class="size-4 text-dimmed transition-transform"
              :class="row.getIsExpanded() && 'rotate-90'"
            />
            {{ row.original.label }}
            <span class="font-normal text-dimmed">
              ({{ row.original.months.length }} mies.)
            </span>
            <span class="sr-only">{{
              row.getIsExpanded() ? 'rozwinięte' : 'zwinięte'
            }}</span>
          </span>
          <template v-else>
            <NuxtLink
              :to="monthLink(row.original.month!)"
              class="font-medium text-highlighted hover:text-mm-violet-light transition-colors"
              @click.stop
            >
              {{ row.original.label }}
            </NuxtLink>
            <UBadge
              v-if="row.original.current"
              label="w trakcie"
              color="neutral"
              variant="soft"
              size="sm"
              class="ml-2"
            />
          </template>
        </template>
        <template #income-cell="{ row }">
          <UiAmount
            class="text-mm-gain"
            :class="row.original.months && 'font-semibold'"
            :value="row.original.income"
            :options="{ includeZero: true }"
          />
        </template>
        <template #expense-cell="{ row }">
          <UiAmount
            class="text-mm-loss"
            :class="row.original.months && 'font-semibold'"
            :value="row.original.expense"
            :options="{ includeZero: true }"
          />
        </template>
        <template
          v-for="key in ['saldo', 'invest', 'wealth'] as const"
          :key="key"
          #[`${key}-cell`]="{ row }"
        >
          <UiAmount
            :class="[
              netClass(pick(row.original, key)),
              row.original.months ? 'font-bold' : 'font-semibold',
            ]"
            :value="pick(row.original, key)"
            :options="{ includeZero: true, signed: true }"
          />
          <AnalysisAdjustmentsNote
            v-if="key === 'wealth'"
            :value="row.original.adjustments"
          />
        </template>
        <template #rate-cell="{ row }">
          {{ formatWholePercent(row.original.rate) }}
        </template>

        <template #body-bottom>
          <tr
            v-for="f in foot"
            :key="f.label"
            class="bg-mm-inset font-semibold"
          >
            <td :class="[footCell, 'text-muted']">
              <UiSkeletonText v-if="loading" width="w-32" inset />
              <template v-else>{{ f.label }}</template>
            </td>
            <template v-if="loading">
              <td v-for="j in 6" :key="j" :class="footCell">
                <UiSkeletonText width="w-20" class="justify-end" inset />
              </td>
            </template>
            <template v-else>
              <td :class="[footCell, 'text-right text-mm-gain']">
                <UiAmount :value="f.income" :options="{ includeZero: true }" />
              </td>
              <td :class="[footCell, 'text-right text-mm-loss']">
                <UiAmount :value="f.expense" :options="{ includeZero: true }" />
              </td>
              <td
                v-for="key in ['saldo', 'invest', 'wealth'] as const"
                :key="key"
                :class="[footCell, 'text-right', netClass(pick(f, key))]"
              >
                <UiAmount
                  :value="pick(f, key)"
                  :options="{ includeZero: true, signed: true }"
                />
                <AnalysisAdjustmentsNote
                  v-if="key === 'wealth'"
                  :value="f.adjustments"
                />
              </td>
              <td :class="[footCell, 'text-right text-muted']">
                {{ formatWholePercent(averages.rate) }}
              </td>
            </template>
          </tr>
        </template>
      </UiTable>
    </div>
  </UiPanel>
</template>
