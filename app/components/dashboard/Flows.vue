<script setup lang="ts">
const {
  income = 0,
  expense = 0,
  loading = false,
} = defineProps<{
  income?: number
  expense?: number
  loading?: boolean
}>()

const empty = computed(() => !income && !expense)
const { addTransaction } = useModals()

const max = computed(() => Math.max(income, expense, 1))
const ratio = (value: number) => Math.max(value / max.value, 0.04)

const bars = computed(() => [
  {
    label: 'Przychody',
    value: income,
    text: 'text-mm-gain',
    bg: 'bg-mm-bar-income',
  },
  {
    label: 'Wydatki',
    value: expense,
    text: 'text-mm-loss',
    bg: 'bg-mm-bar-expense',
  },
])
</script>

<template>
  <DashboardPanel title="Przepływy">
    <div
      v-if="loading"
      class="grid grid-cols-2 gap-4 flex-1 min-h-28 items-end"
    >
      <USkeleton v-for="i in 2" :key="i" class="h-full rounded-md" />
    </div>
    <DashboardAddTile
      v-else-if="empty"
      label="Dodaj pierwszą transakcję"
      class="flex-1 min-h-28"
      @click="addTransaction"
    />
    <div v-else class="grid grid-cols-2 gap-4 flex-1 min-h-28">
      <div v-for="bar in bars" :key="bar.label" class="flex flex-col">
        <div class="flex-1 flex flex-col min-h-0">
          <div :style="{ flexGrow: 1 - ratio(bar.value) }" />
          <p class="text-lg font-bold leading-6 mb-1" :class="bar.text">
            <UiAmount :value="bar.value" compact />
          </p>
          <div
            class="w-full min-h-1 rounded-md transition-[flex-grow] duration-500"
            :class="bar.bg"
            :style="{ flexGrow: ratio(bar.value) }"
          />
        </div>
        <p class="text-caption text-muted mt-2">{{ bar.label }}</p>
      </div>
    </div>
  </DashboardPanel>
</template>
