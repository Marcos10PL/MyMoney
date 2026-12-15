<script setup lang="ts">
const {
  expense,
  income,
  initialTab = 'expense',
} = defineProps<{
  expense: CategoryStat[]
  income: CategoryStat[]
  initialTab?: 'expense' | 'income'
}>()

const tab = ref<'expense' | 'income'>(initialTab)
const all = computed(() => (tab.value === 'expense' ? expense : income))
const max = computed(() => Math.max(...all.value.map((r) => r.total), 1))
const barClass = computed(() => CATEGORY_TABS_BAR[tab.value])
</script>

<template>
  <UModal
    title="Według kategorii"
    :ui="{
      content: 'sm:max-w-2xl',
      body: 'flex flex-col min-h-0 overflow-hidden pt-3 sm:pt-4',
    }"
  >
    <template #body>
      <UTabs
        v-model="tab"
        :items="CATEGORY_TABS"
        :content="false"
        size="sm"
        class="mb-4 w-full shrink-0"
        :ui="{ list: 'w-full', trigger: 'flex-1 justify-center' }"
      />
      <ul
        class="grid grid-cols-[minmax(0,13rem)_1fr_auto] gap-x-3 gap-y-3 content-start flex-1 min-h-0 max-h-[60vh] overflow-y-auto pr-1"
      >
        <li
          v-for="row in all"
          :key="row.categoryId ?? row.name"
          class="grid grid-cols-subgrid col-span-3 items-center"
        >
          <span class="text-sm text-highlighted truncate">{{ row.name }}</span>
          <span class="h-4 rounded-md bg-mm-inset overflow-hidden">
            <span
              class="block h-full rounded-md"
              :class="barClass"
              :style="{ width: `${Math.max((row.total / max) * 100, 2)}%` }"
            />
          </span>
          <span class="whitespace-nowrap">
            <span class="text-sm font-semibold text-highlighted">
              <UiAmount :value="row.total" :options="{ fractionDigits: 0 }" />
            </span>
            <span class="text-caption text-muted tabular-nums ml-4">
              {{ formatPercent(row.percent) }}%
            </span>
          </span>
        </li>
      </ul>
    </template>
  </UModal>
</template>
