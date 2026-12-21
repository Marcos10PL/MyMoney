<script setup lang="ts">
import { parseDate } from '@internationalized/date'

const {
  income = 0,
  expense = 0,
  total = 0,
  period,
  loading = false,
} = defineProps<{
  income?: number
  expense?: number
  total?: number
  period: Period
  loading?: boolean
}>()

const days = computed(() => {
  if (!period.from) return null
  const today = todayIso()
  const end = parseDate(!period.to || period.to > today ? today : period.to)
  const diff = end.compare(parseDate(period.from)) + 1
  return diff > 0 ? diff : null
})

const rate = computed(() => savingsRate(income, expense))

const stats = computed(() => [
  { label: 'Liczba transakcji', value: String(total) },
  {
    label: 'Śr. wydatki dziennie',
    amount: days.value ? expense / days.value : null,
  },
  {
    label: 'Stopa oszczędności',
    value: rate.value == null ? '—' : formatSignedPercent(rate.value, 1),
    class: trendClass(rate.value, 1),
  },
])
</script>

<template>
  <UiPanel
    title="Statystyki"
    info="Liczone dla wybranego okresu i aktywnych filtrów."
  >
    <dl class="divide-y divide-default">
      <div
        v-for="stat in stats"
        :key="stat.label"
        class="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
      >
        <dt class="text-sm text-muted">{{ stat.label }}</dt>
        <dd class="font-semibold text-highlighted tabular-nums">
          <UiSkeletonText v-if="loading" width="w-20" />
          <template v-else-if="'amount' in stat">
            <UiAmount v-if="stat.amount != null" :value="stat.amount" />
            <span v-else>—</span>
          </template>
          <span v-else :class="stat.class">{{ stat.value }}</span>
        </dd>
      </div>
    </dl>
  </UiPanel>
</template>
