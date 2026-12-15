<script setup lang="ts">
import { UBadge } from '#components'
import { h } from 'vue'

const { assetId } = defineProps<{ assetId: string }>()
const emit = defineEmits<{ change: [] }>()

const { data, pending, refresh } = useLazyFetch<APIResponse<AssetPurchase[]>>(
  `/api/investments/assets/${assetId}/purchases`
)

const { openInvestmentBuy, confirm } = useModals()

const openEdit = async (row: AssetPurchase) => {
  if (await openInvestmentBuy({ row })) {
    await refresh()
    emit('change')
  }
}

const openDelete = (row: AssetPurchase) =>
  confirm({
    title: `Usuń transakcję '${row.name}'?`,
    description: 'Tej operacji nie można cofnąć.',
    successMessage: 'Transakcja została usunięta',
    errorMessage: 'Nie udało się usunąć transakcji',
    onConfirm: async () => {
      await $fetch(`/api/transactions/${row.id}`, { method: 'DELETE' })
      await refresh()
      emit('change')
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
            label: TRANSACTION_TYPES_LABELS[val as AppTransactionType],
          }),
      },
      account: {
        mapValue: (_, row) => (row.account as { name: string }).name,
      },
      amount: { isCurrency: true },
      quantity: { mapValue: (val) => formatQuantity(val as string) },
      date: { isDate: true },
    }
  ),
  createActionColumn<AssetPurchase>('Akcje', [
    { edit: true, onClick: openEdit },
    { delete: true, onClick: openDelete },
  ]),
]
</script>

<template>
  <div class="py-2 px-4 bg-muted/40 rounded-lg">
    <p class="text-xs font-semibold text-muted uppercase tracking-wide mb-2">
      Historia transakcji
    </p>
    <UTable
      :data="data?.data ?? []"
      :columns="columns"
      :loading="pending"
      :empty="pending ? 'Ładowanie...' : 'Brak transakcji dla tego aktywa'"
      class="text-sm"
    />
  </div>
</template>
