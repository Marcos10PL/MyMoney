<script setup lang="ts">
import { UBadge } from '#components'
import type { SortingState } from '@tanstack/vue-table'

const { showError } = useToasts()

const limit = 15
const page = ref(1)

const filters = reactive<TransactionFilters>({
  accountIds: [],
  categoryIds: [],
  dateFrom: undefined,
  dateTo: undefined,
  type: undefined,
})

const dateFilter = computed({
  get: () => ({ dateFrom: filters.dateFrom, dateTo: filters.dateTo }),
  set: (val) => {
    filters.dateFrom = val?.dateFrom
    filters.dateTo = val?.dateTo
  },
})

const DEFAULT_SORT_COL: TransactionsSortableColumns = 'createdAt'
const sorting = ref<SortingState>([{ id: DEFAULT_SORT_COL, desc: true }])

const sortBy = computed(() => sorting.value[0]?.id)
const sortOrder = computed(() => (sorting.value[0]?.desc ? 'desc' : 'asc'))

const search = ref('')
const debouncedSearch = useDebounce(search)

watch([filters, sorting, debouncedSearch], () => {
  page.value = 1
})

const { data, pending, error, refresh } = useLazyFetch('/api/transactions', {
  query: {
    limit,
    page,
    sortBy,
    sortOrder,
    search: debouncedSearch,
    ...toRefs(filters),
  },
})

const { openTransaction, openInvestmentBuy, confirm } = useModals()

const isInvestmentTransaction = (transaction: Transaction) =>
  transaction.type === TRANSACTION_TYPES.INVESTMENT_BUY ||
  transaction.type === TRANSACTION_TYPES.INVESTMENT_SELL

const columns = createColumns<Transaction>(
  [
    'name',
    'type',
    'description',
    'amount',
    'date',
    'counterparty',
    'account',
    'category',
    'toAccount',
    'createdAt',
    'updatedAt',
  ],
  {
    name: { isSortable: true },
    type: {
      mapValue: (_, row) =>
        h(
          UBadge,
          { color: TRANSACTION_TYPES_COLORS[row.type], variant: 'subtle' },
          TRANSACTION_TYPES_LABELS[row.type]
        ),
    },
    description: { isPopover: true },
    date: { isDate: true, isSortable: true },
    amount: {
      isCurrency: true,
      isSortable: true,
    },
    account: { mapValue: (_, row) => row.account.name },
    category: {
      mapValue: (_, row) => row.category?.name ?? '--',
    },
    toAccount: {
      mapValue: (_, row) => row.toAccount?.name ?? '--',
    },
    createdAt: { isDate: true, withTime: true, isSortable: true },
    updatedAt: { isDate: true, withTime: true, isSortable: true },
  }
)

const openEdit = async (transaction: Transaction) => {
  const saved = isInvestmentTransaction(transaction)
    ? await openInvestmentBuy({
        preselectedAssetId: transaction.asset?.id,
        row: transaction,
      })
    : await openTransaction({ row: transaction })
  if (saved) refresh()
}

const confirmDelete = (transaction: Transaction) =>
  confirm({
    title: `Usuń transakcję '${transaction.name}'.`,
    description:
      'Czy na pewno chcesz usunąć tę transakcję? Tej operacji nie można cofnąć.',
    successMessage: 'Transakcja została usunięta',
    errorMessage: 'Nie udało się usunąć transakcji',
    onConfirm: async () => {
      await $fetch(`/api/transactions/${transaction.id}`, {
        method: 'DELETE',
      })
      refresh()
    },
  })

const actionColumn = createActionColumn<Transaction>('Akcje', [
  { edit: true, onClick: (transaction) => openEdit(transaction) },
  { delete: true, onClick: (transaction) => confirmDelete(transaction) },
])

const openCreateModal = async () => {
  if (await openTransaction({ row: null })) refresh()
}

watch(error, (err) => {
  if (err) {
    showError('Nie udało się pobrać transakcji')
  }
})

const table = useTemplateRef('table')
const columnVisibility = useLocalStorage('table-columns-transactions', {})
</script>

<template>
  <div>
    <SubHeader
      v-model="columnVisibility"
      :title="`Transakcje (${data?.pagination?.total ?? 0})`"
      create-button
      create-label="Dodaj transakcję"
      :table="table"
      :refresh-loading="pending"
      @create="openCreateModal"
      @refresh="refresh()"
    />

    <div class="my-4 flex flex-col lg:flex-row justify-between gap-2 flex-wrap">
      <UInput
        v-model="search"
        placeholder="Szukaj po nazwie lub typie..."
        icon="i-lucide-search"
        class="w-full lg:max-w-xs"
      />
      <WrappersFilters class="w-full lg:w-fit ml-auto">
        <div
          class="*:w-full *:lg:w-52 grid grid-cols-1 md:grid-cols-3 gap-2 w-full lg:w-fit ml-auto"
        >
          <SelectsCategories
            v-model="filters.categoryIds"
            clearable
            multiple
            class="w-full"
          />
          <SelectsAccounts
            v-model="filters.accountIds"
            clearable
            multiple
            class="w-full"
          />
          <SelectsTransactionTypes
            v-model="filters.type"
            clearable
            class="w-full"
          />
        </div>
      </WrappersFilters>
      <UiDatePerset v-model="dateFilter" />
    </div>

    <div class="flex gap-2 my-4 flex-wrap">
      <UBadge color="success" variant="soft" size="lg">
        Przychody:
        <UiAmount
          :value="data?.sums?.incomeSum"
          :options="{ includeZero: true }"
        />
      </UBadge>
      <UBadge color="error" variant="soft" size="lg">
        Wydatki:
        <UiAmount
          :value="data?.sums?.expenseSum"
          :options="{ includeZero: true }"
        />
      </UBadge>
      <UBadge color="neutral" variant="soft" size="lg">
        Saldo:
        <UiAmount
          :value="(data?.sums?.incomeSum ?? 0) - (data?.sums?.expenseSum ?? 0)"
          :options="{ includeZero: true }"
        />
      </UBadge>
    </div>

    <ClientOnly>
      <UTable
        ref="table"
        v-model:column-visibility="columnVisibility"
        v-model:sorting="sorting"
        :data="(data?.data as unknown as Transaction[]) ?? []"
        :columns="[...columns, actionColumn]"
        :loading="pending"
        :empty="pending ? 'Ładowanie...' : 'Brak transakcji do wyświetlenia'"
        :sorting-options="{ manualSorting: true }"
      />
      <template #fallback>
        <USkeleton
          v-for="i in limit"
          :key="i"
          class="h-12 w-full rounded-md my-2"
        />
      </template>
    </ClientOnly>

    <div class="w-fit ml-auto mt-4">
      <UPagination
        v-model:page="page"
        :items-per-page="limit"
        :sibling-count="0"
        :total="data?.pagination?.total ?? 0"
      />
    </div>
  </div>
</template>
