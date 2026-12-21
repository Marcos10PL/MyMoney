<script setup lang="ts">
const {
  expense = [],
  income = [],
  loading = false,
  selectable = false,
  addTile = true,
  canAdd = true,
  limit = 7,
  selected = [],
  info,
  suffix,
  selectHint = 'Filtruj',
} = defineProps<{
  expense?: CategoryStat[]
  income?: CategoryStat[]
  loading?: boolean
  selectable?: boolean
  addTile?: boolean
  canAdd?: boolean
  limit?: number
  selected?: string[]
  info?: string
  suffix?: string
  selectHint?: string
}>()

const emit = defineEmits<{ select: [categoryId: string] }>()

const onSelect = (row: CategoryStat) => {
  if (selectable && row.categoryId) emit('select', row.categoryId)
}

const isSelected = (row: CategoryStat) =>
  !!row.categoryId && selected.includes(row.categoryId)

const tab = ref<AppCategoryType>(CATEGORY_TYPES.EXPENSE)

const all = computed(() =>
  tab.value === CATEGORY_TYPES.EXPENSE ? expense : income
)
const rows = computed(() => all.value.slice(0, limit))

const slots = computed(() =>
  Math.min(limit, Math.max(expense.length, income.length))
)
const fillers = computed(() => Math.max(slots.value - rows.value.length, 0))

// the tile takes the rows this tab lacks, so both tabs are equally tall
const tileMinRem = computed(
  () => fillers.value * 2 + (slots.value === limit ? -0.75 : 3.5)
)

// one free slot would make a thin strip: the room stays empty instead
const showAddTile = computed(
  () => addTile && rows.value.length < limit && tileMinRem.value >= 3
)
const max = computed(() => Math.max(...all.value.map((r) => r.total), 1))
const barClass = computed(() => CATEGORY_TABS_BAR[tab.value])

const { openCategoryStats, openCategory, addTransaction } = useModals()
const addCategory = async () => {
  if (await openCategory({ row: null })) refreshDashboard()
}
const openAll = () =>
  openCategoryStats({ expense, income, initialTab: tab.value, suffix })
</script>

<template>
  <UiPanel
    title="według kategorii"
    :info="info"
    :add-label="canAdd ? 'Dodaj kategorię' : undefined"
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
        v-if="all.length > limit"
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
      size="md"
      class="@lg:hidden mb-2"
      :ui="{ list: 'w-full', trigger: 'flex-1 justify-center' }"
    />

    <div
      v-if="loading"
      class="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] @md:grid-cols-[9rem_1fr_auto] gap-x-3 gap-y-3 content-start items-center mt-2"
    >
      <template v-for="i in limit" :key="i">
        <div class="h-5 flex items-center">
          <UiSkeleton class="h-3.5 w-3/4" />
        </div>
        <UiSkeleton class="h-5 rounded-md" />
        <UiSkeleton class="h-3.5 w-12" />
      </template>
    </div>
    <template v-else-if="rows.length">
      <ul
        class="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] @md:grid-cols-[9rem_1fr_auto] gap-x-3 gap-y-3 content-start mt-2"
      >
        <li
          v-for="row in rows"
          :key="row.categoryId ?? row.name"
          class="grid grid-cols-subgrid col-span-3"
        >
          <UTooltip
            :text="
              isSelected(row)
                ? `Usuń z filtra: ${row.name}`
                : `${selectHint}: ${row.name}`
            "
            :disabled="!selectable"
          >
            <component
              :is="selectable ? 'button' : 'div'"
              :type="selectable ? 'button' : undefined"
              class="grid grid-cols-subgrid col-span-3 items-center text-left"
              :class="
                selectable && [
                  'cursor-pointer rounded-md -mx-2 px-2 -my-1 py-1 transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary',
                  isSelected(row)
                    ? 'bg-primary/10 ring-1 ring-primary/50'
                    : 'hover:bg-mm-inset-hover',
                ]
              "
              :aria-pressed="selectable ? isSelected(row) : undefined"
              @click="onSelect(row)"
            >
              <DashboardCategoryBar :row :max :bar-class="barClass" :suffix />
            </component>
          </UTooltip>
        </li>
      </ul>
      <div
        v-if="addTile && !showAddTile && fillers"
        :style="{ height: `${fillers * 2}rem` }"
      />
      <UiAddTile
        v-else-if="showAddTile"
        label="Dodaj kategorię"
        class="flex-1 mt-3"
        :style="{ minHeight: `${tileMinRem}rem` }"
        @click="addCategory"
      />
    </template>
    <UiAddTile
      v-else-if="addTile"
      label="Dodaj transakcję"
      class="flex-1 min-h-28"
      @click="addTransaction()"
    />
    <UiEmptyState v-else>
      {{
        tab === CATEGORY_TYPES.EXPENSE
          ? 'Brak wydatków w tym okresie'
          : 'Brak przychodów w tym okresie'
      }}
    </UiEmptyState>
  </UiPanel>
</template>
