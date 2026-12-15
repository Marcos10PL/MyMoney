<script setup lang="ts">
const {
  expense = [],
  income = [],
  loading = false,
} = defineProps<{
  expense?: CategoryStat[]
  income?: CategoryStat[]
  loading?: boolean
}>()

const tab = ref<'expense' | 'income'>('expense')

const LIMIT = 7

const all = computed(() => (tab.value === 'expense' ? expense : income))
const rows = computed(() => all.value.slice(0, LIMIT))

const slots = computed(() =>
  Math.min(LIMIT, Math.max(expense.length, income.length))
)
const fillers = computed(() => Math.max(slots.value - rows.value.length, 0))

const tileMinRem = computed(
  () => fillers.value * 2 + (slots.value === LIMIT ? -0.75 : 3.5)
)
const max = computed(() => Math.max(...all.value.map((r) => r.total), 1))
const barClass = computed(() => CATEGORY_TABS_BAR[tab.value])

const { openCategoryStats, openCategory } = useModals()
const addCategory = async () => {
  if (await openCategory({ row: null })) refreshDashboard()
}
const openAll = () =>
  openCategoryStats({ expense, income, initialTab: tab.value })
</script>

<template>
  <DashboardPanel
    title="według kategorii"
    add-label="Dodaj kategorię"
    @add="addCategory"
  >
    <template #title-extra>
      <UTabs
        v-model="tab"
        :items="CATEGORY_TABS"
        :content="false"
        size="xs"
        class="ml-1 hidden @lg:flex"
      />
    </template>
    <template #actions>
      <button
        v-if="all.length > LIMIT"
        type="button"
        class="text-[13px] font-medium text-mm-violet-light hover:text-highlighted transition-colors cursor-pointer whitespace-nowrap"
        @click="openAll"
      >
        Wszystkie →
      </button>
    </template>

    <UTabs
      v-model="tab"
      :items="CATEGORY_TABS"
      :content="false"
      size="xs"
      class="@lg:hidden mb-2"
      :ui="{ list: 'w-full', trigger: 'flex-1 justify-center' }"
    />

    <div v-if="loading" class="flex-1 space-y-3 mt-2">
      <USkeleton v-for="i in 7" :key="i" class="h-5 rounded-md" />
    </div>
    <template v-else-if="rows.length">
      <!-- subgrid: one amount column width for all rows -->
      <ul
        class="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] @md:grid-cols-[9rem_1fr_auto] gap-x-3 gap-y-3 content-start mt-2"
      >
        <li
          v-for="row in rows"
          :key="row.categoryId ?? row.name"
          class="grid grid-cols-subgrid col-span-3 items-center"
        >
          <span class="text-sm text-highlighted truncate">{{ row.name }}</span>
          <span class="h-5 rounded-md bg-default overflow-hidden">
            <span
              class="block h-full rounded-md transition-[width] duration-500"
              :class="barClass"
              :style="{ width: `${Math.max((row.total / max) * 100, 2)}%` }"
            />
          </span>
          <span
            class="text-sm font-semibold text-highlighted whitespace-nowrap"
          >
            <UiAmount :value="row.total" :options="{ fractionDigits: 0 }" />
          </span>
        </li>
      </ul>
      <DashboardAddTile
        v-if="rows.length < LIMIT"
        label="Dodaj kategorię"
        class="flex-1 mt-3"
        :style="{ minHeight: `${tileMinRem}rem` }"
        @click="addCategory"
      />
    </template>
    <p v-else class="text-sm text-dimmed my-auto text-center">Brak danych</p>
  </DashboardPanel>
</template>
