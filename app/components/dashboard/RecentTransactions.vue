<script setup lang="ts">
import { today } from '@internationalized/date'

const { addTransaction } = useModals()

const { data, loading } = usePageData(
  DASHBOARD_RECENT_TX_KEY,
  (fetch) =>
    fetch('/api/transactions', {
      query: { limit: 5, sortBy: 'date', sortOrder: 'desc' },
    }),
  'Nie udało się pobrać ostatnich transakcji'
)

const transactions = computed(() => data.value?.data ?? [])

const formatDay = (day: string) => {
  const now = today(APP_TIMEZONE)
  if (day === now.toString()) return 'dziś'
  if (day === now.subtract({ days: 1 }).toString()) return 'wczoraj'
  return `${day.slice(8, 10)}.${day.slice(5, 7)}`
}
</script>

<template>
  <UiPanel
    title="Ostatnie transakcje"
    link-label="Wszystkie"
    :link-to="LINKS.TRANSACTIONS"
    add-label="Dodaj transakcję"
    @add="addTransaction"
  >
    <ul v-if="loading" class="flex flex-col divide-y divide-default">
      <UiListRow v-for="i in 5" :key="i" loading icon="" subtitle="">
        <template #trailing />
      </UiListRow>
    </ul>

    <ul
      v-else-if="transactions.length"
      class="flex-1 flex flex-col divide-y divide-default"
    >
      <UiListRow
        v-for="t in transactions"
        :key="t.id"
        :title="t.name"
        :icon="TRANSACTION_TYPE_VISUALS[t.type].icon"
        :icon-label="TRANSACTION_TYPES_LABELS[t.type]"
        :icon-class="TRANSACTION_TYPE_VISUALS[t.type].box"
      >
        <template #subtitle>
          <TransactionsSubtitle :transaction="t" :suffix="formatDay(t.date)" />
        </template>
        <template #trailing>
          <TransactionsSignedAmount
            :type="t.type"
            :amount="t.amount"
            class="font-bold"
          />
        </template>
      </UiListRow>
      <li v-if="transactions.length < 5" class="flex-1 flex pt-3">
        <UiAddTile
          label="Dodaj transakcję"
          class="flex-1 min-h-14"
          @click="addTransaction()"
        />
      </li>
    </ul>

    <UiAddTile
      v-else
      label="Dodaj pierwszą transakcję"
      class="flex-1 min-h-28"
      @click="addTransaction()"
    />
  </UiPanel>
</template>
