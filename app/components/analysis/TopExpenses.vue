<script setup lang="ts">
const { from, to } = defineProps<{
  from?: string
  to?: string
}>()
const emit = defineEmits<{ changed: [] }>()

const LIMIT = 5

// nothing asked until the period is known, or it'd fetch everything
const { data, refresh } = usePageData(
  () => `top-expenses-${from}-${to}`,
  (fetch) =>
    from && to
      ? fetch('/api/transactions', {
          query: {
            limit: LIMIT,
            sortBy: 'amount',
            sortOrder: 'desc',
            types: [TRANSACTION_TYPES.EXPENSE],
            dateFrom: from,
            dateTo: to,
          },
        })
      : Promise.resolve(null),
  'Nie udało się pobrać największych wydatków'
)
const rows = computed(() => data.value?.data ?? [])

const { openTransaction } = useModals()
const edit = async (row: Transaction) => {
  if (!(await openTransaction({ row }))) return
  await refresh()
  emit('changed')
}

const allLink = computed(() =>
  transactionsLink({
    period: { from, to },
    types: [TRANSACTION_TYPES.EXPENSE],
    sort: { id: 'amount', desc: true },
  })
)
</script>

<template>
  <UiPanel title="Największe wydatki" link-label="Wszystkie" :link-to="allLink">
    <ul v-if="!data" class="flex flex-col divide-y divide-default">
      <UiListRow
        v-for="i in LIMIT"
        :key="i"
        loading
        icon=""
        subtitle=""
        @click="() => {}"
      >
        <template #trailing />
      </UiListRow>
    </ul>

    <ul v-else-if="rows.length" class="flex flex-col divide-y divide-default">
      <UiListRow
        v-for="(t, i) in rows"
        :key="t.id"
        :title="t.name"
        :subtitle="
          [t.category?.name, formatDate(t.date)].filter(Boolean).join(' · ')
        "
        icon-class="bg-mm-loss/10 text-mm-loss"
        @click="edit(t)"
      >
        <template #icon>
          <span class="text-sm font-bold tabular-nums">{{ i + 1 }}</span>
        </template>
        <template #trailing>
          <p class="font-bold tabular-nums text-mm-loss">
            <UiAmount :value="Number(t.amount)" />
          </p>
        </template>
      </UiListRow>
    </ul>

    <UiEmptyState v-else>Brak wydatków w tym okresie</UiEmptyState>
  </UiPanel>
</template>
