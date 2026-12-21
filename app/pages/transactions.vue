<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'
import { UiActionButton } from '#components'

useHead({ title: 'Transakcje' })

const uiStore = useUiStore()
const { addTransaction, editTransaction, confirmDelete } = useModals()

const limit = 15

const {
  period,
  filters,
  applyFilters,
  filterCount,
  page,
  sorting,
  search,
  apiQuery,
  summaryQuery,
} = useTransactionsQuery(limit)

const {
  data,
  pending,
  loading: showSkeleton,
  refresh: refreshList,
} = usePageData(
  () => `transactions-${JSON.stringify(apiQuery.value)}`,
  (fetch) => fetch('/api/transactions', { query: apiQuery.value }),
  'Nie udało się pobrać transakcji'
)

const {
  data: summaryRes,
  pending: summaryPending,
  loading: summaryLoading,
  refresh: refreshSummary,
} = usePageData(
  () => `transactions-summary-${JSON.stringify(summaryQuery.value)}`,
  (fetch) =>
    fetch('/api/transactions/summary', { query: summaryQuery.value }).then(
      (r) => r.data
    ),
  'Nie udało się pobrać podsumowania'
)

const { data: debtorsRes, refresh: refreshDebtors } = usePageData(
  'transactions-debtors',
  (fetch) => fetch('/api/transactions/debtors'),
  'Nie udało się pobrać dłużników'
)
const debtors = computed(() => debtorsRes.value?.data ?? [])

const refresh = () =>
  Promise.all([refreshList(), refreshSummary(), refreshDebtors()])

const filtersOpen = ref(false)
const clearFilters = () =>
  applyFilters({ types: [], categoryIds: [], accountIds: [] })

const columns = createColumns<Transaction>(['name', 'amount', 'date'], {
  name: { isSortable: true },
  date: { isDate: true, isSortable: true },
  amount: { isSortable: true },
}).map((col) =>
  'accessorKey' in col && col.accessorKey !== 'name'
    ? {
        ...col,
        meta: { class: { th: col.accessorKey === 'amount' ? 'w-36' : 'w-32' } },
      }
    : col
)

const openEdit = async (transaction: Transaction) => {
  if (await editTransaction(transaction)) refresh()
}
const onRowSelect = (_e: Event, row: { original: Transaction }) => {
  if (!showSkeleton.value) openEdit(row.original)
}

const deleteEffect = (t: Transaction) => {
  if (!t.account) return 'Zmieni się wkład i zwrot aktywa.'
  if (t.type !== TRANSACTION_TYPES.TRANSFER) return 'Saldo konta się zmieni.'
  return t.toAccount
    ? 'Przelew zniknie z obu kont.'
    : 'Wpływ zniknie z tego konta.'
}

const deleteTransaction = (transaction: Transaction) =>
  confirmDelete({
    title: `Usunąć transakcję „${transaction.name}”?`,
    description: `${deleteEffect(transaction)} Tej operacji nie można cofnąć.`,
    success: 'Transakcja została usunięta',
    error: 'Nie udało się usunąć transakcji',
    url: `/api/transactions/${transaction.id}`,
    then: refresh,
  })

const actionColumn: TableColumn<Transaction> = {
  id: ACTIONS_ID_COLUMN,
  header: actionsHeader,
  meta: { class: { th: 'w-16' } },
  cell: ({ row }) =>
    h(UiActionButton, {
      action: 'delete',
      subject: row.original.name,
      onClick: () => deleteTransaction(row.original),
    }),
}
const allColumns = [...columns, actionColumn]
const SKELETON_CELLS: SkeletonCells = {
  name: () => entrySkeleton('w-2/5', 'w-1/4'),
  date: 'w-24',
  [ACTIONS_ID_COLUMN]: null,
}

watch(
  data,
  (value) => {
    if (import.meta.server) return
    const served = value?.pagination?.page
    if (served && served !== page.value) page.value = served
  },
  { immediate: true }
)

const rangeLabel = computed(() => {
  const total = data.value?.pagination?.total ?? 0
  if (!total) return ''
  const from = (page.value - 1) * limit + 1
  return `${from}–${Math.min(page.value * limit, total)} z ${total}`
})

const income = computed(() => summaryRes.value?.sums.incomeSum ?? 0)
const expense = computed(() => summaryRes.value?.sums.expenseSum ?? 0)

const typeLook = (type: AppTransactionType) => {
  const { icon, box, text } = TRANSACTION_TYPE_VISUALS[type]
  return { icon, box, text }
}
const summary = computed(() => [
  {
    label: 'Saldo',
    value: income.value - expense.value,
    signed: true,
    icon: 'i-lucide-scale',
    box: 'bg-mm-violet/10 text-mm-violet-light',
    text: netClass(income.value - expense.value),
  },
  {
    label: 'Przychody',
    value: income.value,
    ...typeLook(TRANSACTION_TYPES.INCOME),
  },
  {
    label: 'Wydatki',
    value: expense.value,
    ...typeLook(TRANSACTION_TYPES.EXPENSE),
  },
])

const categoryStats = computed(() => {
  const rows = summaryRes.value?.categories ?? []
  const pick = (type: AppCategoryType, sum: number) =>
    categoryShares(
      rows
        .filter((r) => r.type === type)
        .map((r) => ({ categoryId: r.id, name: r.name, total: r.total })),
      sum
    )
  return {
    expense: pick(CATEGORY_TYPES.EXPENSE, expense.value),
    income: pick(CATEGORY_TYPES.INCOME, income.value),
  }
})

const toggleCategory = (id: string) =>
  applyFilters({
    ...filters.value,
    categoryIds: toggleItem(filters.value.categoryIds, id),
  })

const loadedPeriod = shallowRef(period.value)
watch(summaryPending, (isPending) => {
  if (!isPending) loadedPeriod.value = period.value
})

const view = ref<'list' | 'stats'>('list')
const VIEW_TABS = [
  { label: 'Lista', value: 'list', icon: 'i-lucide-list' },
  { label: 'Statystyki', value: 'stats', icon: 'i-lucide-chart-pie' },
]
</script>

<template>
  <div>
    <SubHeader
      :title="`Transakcje (${data?.pagination?.total ?? 0})`"
      create-button
      create-label="Dodaj transakcję"
      @create="addTransaction"
    >
      <template #center>
        <TransactionsPeriodPicker v-model="period" />
      </template>
    </SubHeader>

    <UiStatSlider
      class="@3xl/main:hidden mb-4"
      :stats="summary"
      :loading="summaryLoading"
    />

    <div class="hidden @3xl/main:grid grid-cols-3 gap-3 mb-4 @5xl/main:hidden">
      <UCard
        v-for="tile in summary"
        :key="tile.label"
        :ui="{ body: '@container p-4 sm:p-4 flex items-center gap-3.5' }"
      >
        <span
          class="size-10 rounded-xl flex items-center justify-center shrink-0"
          :class="tile.box"
        >
          <UIcon :name="tile.icon" class="size-5" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="mm-label">{{ tile.label }}</p>
          <UiSkeletonText
            v-if="summaryLoading"
            class="text-base @[15rem]:text-lg @2xs:text-xl font-bold leading-7"
            width="w-32"
          />
          <p
            v-else
            class="text-base @[15rem]:text-lg @2xs:text-xl font-bold leading-7 truncate"
            :class="tile.text"
            :title="
              uiStore.hideAmounts ? undefined : formatCurrency(tile.value)
            "
          >
            <UiAmount
              :value="tile.value"
              :options="{ includeZero: true, signed: tile.signed }"
            />
          </p>
        </div>
      </UCard>
    </div>

    <UTabs
      v-model="view"
      :items="VIEW_TABS"
      :content="false"
      class="@5xl/main:hidden mb-4"
      :ui="{ list: 'w-full', trigger: 'flex-1' }"
    />

    <div
      class="grid grid-cols-1 @5xl/main:grid-cols-[minmax(0,1fr)_24rem] @7xl/main:grid-cols-[minmax(0,1fr)_28rem] gap-4 items-start"
    >
      <UCard
        class="mm-table-card min-w-0"
        :class="view === 'list' ? '' : 'hidden @5xl/main:block'"
        :ui="{
          header: 'px-4 sm:px-4 py-3',
          body: 'p-0 sm:p-0',
          footer: 'px-4 sm:px-4 py-3',
        }"
      >
        <template #header>
          <div class="flex flex-wrap items-center gap-2">
            <UInput
              v-model="search"
              :maxlength="VALIDATION.SEARCH_MAX_LENGTH"
              placeholder="Szukaj po nazwie..."
              aria-label="Szukaj transakcji"
              icon="i-lucide-search"
              size="lg"
              class="basis-full @xl/main:basis-auto @xl/main:flex-1 @xl/main:max-w-sm min-w-0"
            />
            <UFieldGroup size="lg" class="flex-1 @xl/main:flex-none">
              <UButton
                icon="i-lucide-sliders-horizontal"
                :color="filterCount ? 'primary' : 'neutral'"
                variant="subtle"
                class="flex-1 justify-center"
                @click="filtersOpen = true"
              >
                Filtry
                <!-- plain span: a UBadge here would pick up the field group's styling -->
                <span
                  v-if="filterCount"
                  class="min-w-5 h-5 px-1.5 rounded-full text-xs font-semibold tabular-nums flex items-center justify-center bg-primary text-white dark:bg-mm-violet-light dark:text-[#1a1033]"
                >
                  {{ filterCount }}
                </span>
              </UButton>
              <UiIconButton
                v-if="filterCount"
                icon="i-lucide-x"
                label="Wyczyść filtry"
                color="primary"
                variant="subtle"
                @click="clearFilters"
              />
            </UFieldGroup>
            <UiIconButton
              icon="material-symbols:refresh-rounded"
              label="Odśwież dane"
              color="neutral"
              variant="soft"
              size="lg"
              :loading="pending"
              class="ml-auto"
              @click="refresh()"
            />
          </div>
        </template>

        <UiTable
          v-model:sorting="sorting"
          :data="data?.data ?? []"
          :columns="allColumns"
          :skeleton="showSkeleton"
          :skeleton-rows="limit"
          :skeleton-cells="SKELETON_CELLS"
          :loading="pending && !showSkeleton"
          :empty="
            filterCount || search.trim()
              ? 'Brak transakcji spełniających filtry'
              : 'Brak transakcji w tym okresie'
          "
          :sorting-options="{ manualSorting: true }"
          :ui="{
            base: 'table-fixed w-full min-w-160',
            thead: 'border-t-0',
            td: 'py-2.5',
          }"
          @select="onRowSelect"
        >
          <template #name-cell="{ row }">
            <div class="flex items-center gap-3 min-w-0">
              <span
                class="size-9 rounded-lg flex items-center justify-center shrink-0"
                :class="TRANSACTION_TYPE_VISUALS[row.original.type].box"
              >
                <UIcon
                  :name="TRANSACTION_TYPE_VISUALS[row.original.type].icon"
                  class="size-4"
                />
                <span class="sr-only">{{
                  TRANSACTION_TYPES_LABELS[row.original.type]
                }}</span>
              </span>
              <div class="min-w-0">
                <div class="flex items-center gap-1 min-w-0">
                  <p class="font-medium text-highlighted truncate">
                    {{ row.original.name }}
                  </p>
                  <UiInfoPopover
                    v-if="row.original.description"
                    :description="row.original.description"
                    variant="ghost"
                    size="xs"
                    align="start"
                    class="shrink-0 -my-1"
                  />
                </div>
                <TransactionsSubtitle :transaction="row.original" />
              </div>
            </div>
          </template>
          <template #amount-cell="{ row }">
            <TransactionsSignedAmount
              :type="row.original.type"
              :amount="row.original.amount"
              class="font-semibold"
            />
          </template>
        </UiTable>

        <template #footer>
          <div class="flex items-center justify-between gap-3">
            <p class="text-caption text-muted tabular-nums">
              {{ rangeLabel }}
            </p>
            <UPagination
              v-model:page="page"
              :items-per-page="limit"
              :sibling-count="0"
              :total="data?.pagination?.total ?? 0"
              size="sm"
            />
          </div>
        </template>
      </UCard>

      <div
        class="flex flex-col gap-4"
        :class="view === 'stats' ? '' : 'hidden @5xl/main:flex'"
      >
        <TransactionsSummaryCard
          :tiles="summary"
          :loading="summaryLoading"
          class="hidden @5xl/main:flex"
        >
          <DashboardDebtorsButton
            v-if="debtors.length"
            :debtors="debtors"
            class="mt-4"
          />
        </TransactionsSummaryCard>
        <DashboardDebtorsButton
          v-if="debtors.length"
          :debtors="debtors"
          class="@5xl/main:hidden"
        />
        <TransactionsStatsPanel
          :income="income"
          :expense="expense"
          :total="data?.pagination?.total ?? 0"
          :period="loadedPeriod"
          :loading="summaryLoading"
        />
        <DashboardSpending
          :expense="categoryStats.expense"
          :income="categoryStats.income"
          :loading="summaryLoading"
          selectable
          :add-tile="false"
          :selected="filters.categoryIds"
          info="Liczone dla wybranego okresu i aktywnych filtrów. Kliknięcie kategorii dodaje ją do filtra."
          @select="toggleCategory"
        />
      </div>
    </div>

    <TransactionsFiltersModal
      v-model:open="filtersOpen"
      :filters="filters"
      @apply="applyFilters"
    />
  </div>
</template>
