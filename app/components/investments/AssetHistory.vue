<script setup lang="ts">
const { assetId } = defineProps<{ assetId: string }>()
const emit = defineEmits<{
  edit: [snapshot: AssetSnapshot]
  change: []
}>()

const { data, pending, refresh } = useLazyFetch<APIResponse<AssetSnapshot[]>>(
  `/api/investments/assets/${assetId}/snapshots`
)

const snapshots = computed(() => (data.value?.data ?? []).slice().reverse())

const { confirm } = useModals()

const openDelete = (row: AssetSnapshot) =>
  confirm({
    title: `Usuń pomiar z ${formatDate(row.date)}?`,
    description: 'Tej operacji nie można cofnąć.',
    successMessage: 'Pomiar został usunięty',
    errorMessage: 'Nie udało się usunąć pomiaru',
    onConfirm: async () => {
      await $fetch(`/api/investments/assets/${assetId}/snapshots/${row.id}`, {
        method: 'DELETE',
      })
      await refresh()
      emit('change')
    },
  })

const columns = [
  ...createColumns<AssetSnapshot & Record<string, unknown>>(['date', 'value'], {
    date: { isDate: true },
    value: { isCurrency: true },
  }),
  createActionColumn<AssetSnapshot>('', [
    { edit: true, onClick: (row) => emit('edit', row) },
    { delete: true, onClick: openDelete },
  ]),
]

defineExpose({ refresh })
</script>

<template>
  <UTable
    :data="snapshots"
    :columns="columns"
    :loading="pending"
    :empty="pending ? 'Ładowanie...' : 'Brak pomiarów.'"
  />
</template>
