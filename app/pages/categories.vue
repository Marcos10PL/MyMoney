<script setup lang="ts">
useHead({ title: 'Kategorie' })
const store = useCategoriesStore()
const { openCategory, openCategoryDelete } = useModals()

const { pending } = usePageData(
  'categories-page',
  () => store.fetchCategories({ force: true }),
  'Nie udało się pobrać kategorii'
)

const showSkeleton = computed(
  () => !store.loaded && (store.loading || pending.value)
)

const { usePreference } = usePreferencesStore()
const collapsed = usePreference('categoriesCollapsed', [])
const toggle = (type: AppCategoryType) =>
  (collapsed.value = toggleItem(collapsed.value, type))

const search = reactive<Record<AppCategoryType, string>>({
  expense: '',
  income: '',
})

const panels = computed(() => {
  const of = (type: AppCategoryType) => {
    const term = search[type].trim().toLowerCase()
    const own = store.categories.filter((c) => c.type === type)
    return {
      total: own.length,
      categories: own
        .filter((c) => !term || c.name.toLowerCase().includes(term))
        .sort(
          (a, b) =>
            b.transactionsCount - a.transactionsCount ||
            a.name.localeCompare(b.name, 'pl')
        ),
    }
  }
  return [
    {
      type: CATEGORY_TYPES.EXPENSE,
      title: 'Wydatki',
      ...of(CATEGORY_TYPES.EXPENSE),
    },
    {
      type: CATEGORY_TYPES.INCOME,
      title: 'Przychody',
      ...of(CATEGORY_TYPES.INCOME),
    },
  ]
})

const addCategory = (type?: AppCategoryType) =>
  openCategory({ row: null, type })
const editCategory = (category: Category) => openCategory({ row: category })
const deleteCategory = (category: Category) => openCategoryDelete({ category })

const categoryLink = (category: Category) =>
  transactionsLink({ categoryId: category.id, period: RANGE_ALL })
</script>

<template>
  <div>
    <SubHeader
      title="Kategorie"
      create-button
      create-label="Dodaj kategorię"
      @create="addCategory()"
    />

    <div class="space-y-4">
      <UiPanel
        v-for="panel in panels"
        :key="panel.type"
        :title="panel.title"
        :add-label="`Dodaj kategorię: ${CATEGORY_TYPES_LABELS[panel.type].toLowerCase()}`"
        @add="addCategory(panel.type)"
      >
        <template #actions>
          <span
            v-if="!showSkeleton"
            class="text-caption text-dimmed tabular-nums"
          >
            {{ panel.total }}<span class="sr-only"> kategorii</span>
          </span>
          <UiActionButton
            :icon="
              collapsed.includes(panel.type)
                ? 'i-lucide-chevron-down'
                : 'i-lucide-chevron-up'
            "
            :label="collapsed.includes(panel.type) ? 'Rozwiń' : 'Zwiń'"
            :subject="panel.title"
            :expanded="!collapsed.includes(panel.type)"
            class="-my-1 -me-1.5"
            @click="toggle(panel.type)"
          />
        </template>

        <template v-if="!collapsed.includes(panel.type)">
          <UInput
            v-if="showSkeleton || panel.total > SEARCH_FROM"
            v-model="search[panel.type]"
            :maxlength="VALIDATION.SEARCH_MAX_LENGTH"
            placeholder="Szukaj..."
            :aria-label="`Szukaj: ${panel.title.toLowerCase()}`"
            icon="i-lucide-search"
            class="mb-3 w-full @xl/main:max-w-xs"
          />

          <div
            v-if="showSkeleton"
            class="grid grid-cols-[repeat(auto-fill,minmax(21rem,1fr))] gap-2"
          >
            <UiSkeleton v-for="n in 8" :key="n" class="h-11 rounded-lg" />
          </div>
          <div
            v-else-if="panel.categories.length"
            class="grid grid-cols-[repeat(auto-fill,minmax(21rem,1fr))] gap-2"
          >
            <CategoriesTile
              v-for="category in panel.categories"
              :key="category.id"
              :category="category"
              :transactions-link="categoryLink(category)"
              @edit="editCategory(category)"
              @delete="deleteCategory(category)"
            />
          </div>
          <UiEmptyState v-else-if="panel.total"
            >Nic nie znaleziono</UiEmptyState
          >
          <UiAddTile
            v-else
            label="Dodaj pierwszą kategorię"
            class="w-full min-h-28"
            @click="addCategory(panel.type)"
          />
        </template>
      </UiPanel>
    </div>
  </div>
</template>
