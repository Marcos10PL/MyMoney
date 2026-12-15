<script setup lang="ts">
import { UBadge } from '#components'
import { h } from 'vue'

const route = useRoute()
const id = route.params.id as string

const assetsStore = useAssetsStore()
onMounted(() => assetsStore.fetchAssets())

const { data, pending, refresh } = useLazyFetch<APIResponse<AssetPurchase[]>>(
  `/api/investments/assets/${id}/purchases`
)

const { openInvestmentBuy, confirm } = useModals()

const openBuy = async (row: AssetPurchase | null) => {
  if (!(await openInvestmentBuy({ preselectedAssetId: id, row }))) return
  await refresh()
  assetsStore.fetchAssets({ force: true })
}
const openCreate = () => openBuy(null)
const openEdit = (row: AssetPurchase) => openBuy(row)

const openDelete = (row: AssetPurchase) =>
  confirm({
    title: `Usuń transakcję '${row.name}'?`,
    description: 'Tej operacji nie można cofnąć.',
    successMessage: 'Transakcja została usunięta',
    errorMessage: 'Nie udało się usunąć transakcji',
    onConfirm: async () => {
      await $fetch(`/api/transactions/${row.id}`, { method: 'DELETE' })
      await refresh()
      assetsStore.fetchAssets({ force: true })
    },
  })

const columns = [
  ...createColumns<AssetPurchase>(
    ['name', 'type', 'account', 'amount', 'quantity', 'date'],
    {
      type: {
        mapValue: (val) =>
          h(UBadge, {
            variant: 'subtle',
            color:
              val === TRANSACTION_TYPES.INVESTMENT_BUY ? 'warning' : 'primary',
            label: TRANSACTION_TYPES_LABELS[val as never],
          }),
      },
      account: { mapValue: (_, row) => row.account.name },
      amount: { isCurrency: true },
      quantity: { mapValue: (val) => formatQuantity(val as number) },
      date: { isDate: true },
    }
  ),
  createActionColumn<AssetPurchase>('Akcje', [
    { edit: true, onClick: openEdit },
    { delete: true, onClick: openDelete },
  ]),
]

const table = useTemplateRef('table')
const columnVisibility = useLocalStorage(
  `table-columns-asset-transactions-${id}`,
  {}
)

const columnVisibilityComputed = computed({
  get: () => columnVisibility.value,
  set: (val) => {
    columnVisibility.value = val
  },
})

provide(assetDetailLayoutKey, {
  createLabel: 'Zakup / sprzedaż',
  openCreate,
  loading: computed(() => pending.value),
  table: computed(() => table.value),
  columnVisibility: columnVisibilityComputed,
  onRefresh: () => refresh(),
})
</script>

<template>
  <WrappersAssetDetail>
    <UTable
      ref="table"
      v-model:column-visibility="columnVisibility"
      :data="data?.data ?? []"
      :columns="columns"
      :loading="pending"
      :empty="pending ? 'Ładowanie…' : 'Brak transakcji dla tego aktywa'"
      class="mt-4"
    />
  </WrappersAssetDetail>
</template>
