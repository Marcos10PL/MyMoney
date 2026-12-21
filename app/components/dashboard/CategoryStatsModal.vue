<script setup lang="ts">
const {
  expense,
  income,
  initialTab = CATEGORY_TYPES.EXPENSE,
  suffix,
} = defineProps<{
  expense: CategoryStat[]
  income: CategoryStat[]
  initialTab?: AppCategoryType
  suffix?: string
}>()

const tab = ref<AppCategoryType>(initialTab)
const all = computed(() =>
  tab.value === CATEGORY_TYPES.EXPENSE ? expense : income
)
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
        size="md"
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
          <DashboardCategoryBar
            :row
            :max
            :bar-class="barClass"
            :suffix
            track="h-4 bg-mm-inset"
          >
            <span class="text-caption text-muted tabular-nums ml-4">
              {{ formatPercent(row.percent) }}%
            </span>
          </DashboardCategoryBar>
        </li>
      </ul>
    </template>
  </UModal>
</template>
