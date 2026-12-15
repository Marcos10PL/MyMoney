<script setup lang="ts">
const { addTransaction } = useModals()
const uiStore = useUiStore()

const { data, pending } = useLazyFetch('/api/transactions', {
  key: DASHBOARD_RECENT_TX_KEY,
  query: { limit: 10, sortBy: 'date', sortOrder: 'desc' },
})

// Transfers are stored as two rows; show only the outgoing one
const transactions = computed(() =>
  ((data.value?.data ?? []) as unknown as Transaction[])
    .filter((t) => !(t.type === TRANSACTION_TYPES.TRANSFER && !t.toAccount))
    .slice(0, 5)
)

type Visual = {
  icon: string
  box: string
  sign: '+' | '-' | ''
  amount: string
}

const VISUALS: Record<AppTransactionType, Visual> = {
  income: {
    icon: 'i-lucide-arrow-down-left',
    box: 'bg-mm-gain/10 text-mm-gain',
    sign: '+',
    amount: 'text-mm-gain',
  },
  expense: {
    icon: 'i-lucide-arrow-up-right',
    box: 'bg-mm-loss/10 text-mm-loss',
    sign: '-',
    amount: 'text-mm-loss',
  },
  investment_buy: {
    icon: 'i-lucide-diamond',
    box: 'bg-mm-cyan/10 text-mm-cyan',
    sign: '-',
    amount: 'text-highlighted',
  },
  investment_sell: {
    icon: 'i-lucide-diamond',
    box: 'bg-mm-cyan/10 text-mm-cyan',
    sign: '+',
    amount: 'text-highlighted',
  },
  transfer: {
    icon: 'i-lucide-arrow-left-right',
    box: 'bg-accented text-toned',
    sign: '',
    amount: 'text-highlighted',
  },
  loan_given: {
    icon: 'i-lucide-hand-coins',
    box: 'bg-warning/10 text-warning',
    sign: '-',
    amount: 'text-warning',
  },
  loan_returned: {
    icon: 'i-lucide-hand-coins',
    box: 'bg-warning/10 text-warning',
    sign: '+',
    amount: 'text-warning',
  },
}

const formatDay = (date: string | Date) => {
  const d = new Date(date)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (d.toDateString() === today.toDateString()) return 'dziś'
  if (d.toDateString() === yesterday.toDateString()) return 'wczoraj'
  return d.toLocaleDateString('pl-PL', { day: '2-digit', month: '2-digit' })
}

const subtitle = (t: Transaction) => {
  const parts: string[] = []
  if (t.type === TRANSACTION_TYPES.TRANSFER && t.toAccount) {
    parts.push(`${t.account.name} → ${t.toAccount.name}`)
  } else {
    if (t.category) parts.push(t.category.name)
    else if (t.asset) parts.push('Inwestycja')
    else if (t.counterparty) parts.push(t.counterparty)
    parts.push(t.account.name)
  }
  parts.push(formatDay(t.date))
  return parts.join(' · ')
}
</script>

<template>
  <DashboardPanel
    title="Ostatnie transakcje"
    link-label="Wszystkie"
    :link-to="LINKS.TRANSACTIONS"
    add-label="Dodaj transakcję"
    @add="addTransaction"
  >
    <div v-if="pending && !data" class="space-y-3">
      <USkeleton v-for="i in 5" :key="i" class="h-12 rounded-xl" />
    </div>

    <ul
      v-else-if="transactions.length"
      class="flex-1 flex flex-col divide-y divide-default"
    >
      <li
        v-for="t in transactions"
        :key="t.id"
        class="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
      >
        <span
          class="size-9 rounded-lg flex items-center justify-center shrink-0"
          :class="VISUALS[t.type].box"
        >
          <UIcon :name="VISUALS[t.type].icon" class="size-4" />
        </span>
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-highlighted truncate">
            {{ t.name }}
          </p>
          <p class="text-caption text-muted truncate">{{ subtitle(t) }}</p>
        </div>
        <p
          class="font-bold shrink-0 tabular-nums"
          :class="VISUALS[t.type].amount"
        >
          <template v-if="!uiStore.hideAmounts">{{
            VISUALS[t.type].sign
          }}</template>
          <UiAmount :value="Number(t.amount)" />
        </p>
      </li>
      <li v-if="transactions.length < 5" class="flex-1 flex pt-3">
        <DashboardAddTile
          label="Dodaj transakcję"
          class="flex-1 min-h-14"
          @click="addTransaction()"
        />
      </li>
    </ul>

    <p v-else class="text-sm text-dimmed my-auto text-center">
      Brak transakcji
    </p>
  </DashboardPanel>
</template>
