<script lang="ts" setup>
useHead({ title: 'Przegląd' })

const { data: stats, loading: statsLoading } = useDashboardStats()
const totals = computed(() => stats.value?.totals)

// client-only clock, ticks at the start of every minute
const now = ref<Date | null>(null)
let timer: ReturnType<typeof setTimeout> | undefined
const tick = () => {
  now.value = new Date()
  const msToNextMinute = 60_000 - (Date.now() % 60_000)
  timer = setTimeout(tick, msToNextMinute + 50)
}
onMounted(tick)
onBeforeUnmount(() => clearTimeout(timer))

const today = computed(() => {
  if (!now.value) return ''
  const date = now.value.toLocaleDateString('pl-PL', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
  const time = now.value.toLocaleTimeString('pl-PL', {
    hour: '2-digit',
    minute: '2-digit',
  })
  return `${date.charAt(0).toUpperCase()}${date.slice(1)} · ${time}`
})
</script>

<template>
  <div class="space-y-4">
    <h1 class="sr-only">Przegląd</h1>
    <p class="text-sm text-muted h-5 tabular-nums">{{ today }}</p>

    <DashboardNetWorthHero :stats="stats" :loading="statsLoading" />

    <div
      class="grid grid-cols-1 @2xl/main:grid-cols-2 @6xl/main:grid-cols-12 gap-4"
    >
      <DashboardFlows
        class="@6xl/main:col-span-4"
        :income="totals?.income"
        :expense="totals?.expense"
        :loading="statsLoading"
      />
      <DashboardSavingsRate
        class="@6xl/main:col-span-3"
        :income="totals?.income"
        :expense="totals?.expense"
        :loading="statsLoading"
      />
      <DashboardPortfolios class="@2xl/main:col-span-2 @6xl/main:col-span-5" />
    </div>

    <div class="grid grid-cols-1 @5xl/main:grid-cols-12 gap-4">
      <DashboardRecentTransactions class="@5xl/main:col-span-7" />
      <DashboardTopBalances
        class="@5xl/main:col-span-5"
        :accounts="stats?.accounts"
        :loading="statsLoading"
      />
    </div>

    <div class="grid grid-cols-1 @5xl/main:grid-cols-12 gap-4">
      <DashboardSpending
        class="@5xl/main:col-span-7"
        :expense="stats?.topExpenseCategories"
        :income="stats?.topIncomeCategories"
        :loading="statsLoading"
      />
      <DashboardInvestmentStructure
        :investments="stats?.investments"
        :loading="statsLoading"
        class="@5xl/main:col-span-5"
      />
    </div>
  </div>
</template>
