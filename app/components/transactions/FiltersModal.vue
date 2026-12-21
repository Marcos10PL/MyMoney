<script setup lang="ts">
const open = defineModel<boolean>('open', { default: false })
const { filters } = defineProps<{ filters: ListFilters }>()
const emit = defineEmits<{ apply: [filters: ListFilters] }>()

const categoriesStore = useCategoriesStore()
const accountsStore = useAccountsStore()

const draft = reactive<ListFilters>({
  types: [],
  categoryIds: [],
  accountIds: [],
})

watch(
  open,
  (isOpen) => {
    if (!isOpen) return
    draft.types = [...filters.types]
    draft.categoryIds = [...filters.categoryIds]
    draft.accountIds = [...filters.accountIds]
    categoriesStore.fetchCategories()
    accountsStore.fetchAccounts()
  },
  { immediate: true }
)

const draftCount = computed(
  () => draft.types.length + draft.categoryIds.length + draft.accountIds.length
)

const clear = () => {
  draft.types = []
  draft.categoryIds = []
  draft.accountIds = []
}

const apply = () => {
  // a category hidden by the type choice would only empty the list
  const allowed = new Set(
    categoriesStore.categories
      .filter((c) => categoryTypes.value.includes(c.type))
      .map((c) => c.id)
  )
  emit('apply', {
    types: [...draft.types],
    categoryIds: draft.categoryIds.filter((id) => allowed.has(id)),
    accountIds: [...draft.accountIds],
  })
  open.value = false
}

const TYPE_ORDER: AppTransactionType[] = [
  TRANSACTION_TYPES.INCOME,
  TRANSACTION_TYPES.EXPENSE,
  TRANSACTION_TYPES.TRANSFER,
  TRANSACTION_TYPES.LOAN_GIVEN,
  TRANSACTION_TYPES.LOAN_RETURNED,
  TRANSACTION_TYPES.INVESTMENT_BUY,
  TRANSACTION_TYPES.INVESTMENT_SELL,
]

const categoryTypes = computed<AppCategoryType[]>(() =>
  draft.types.length
    ? CATEGORY_TABS.map((t) => t.value).filter((t) => draft.types.includes(t))
    : CATEGORY_TABS.map((t) => t.value)
)

const categoryGroups = computed(() =>
  CATEGORY_TABS.filter((tab) => categoryTypes.value.includes(tab.value)).map(
    (tab) => ({
      label: tab.label,
      items: categoriesStore.categories
        .filter((c) => c.type === tab.value)
        .sort((x, y) => y.usageCount - x.usageCount)
        .map((c) => ({ value: c.id, label: c.name })),
    })
  )
)

const accountGroups = useAccountGroups()
</script>

<template>
  <UModal
    v-model:open="open"
    title="Filtry"
    description="Zmiany zostaną zastosowane po zatwierdzeniu."
    :ui="{ content: 'sm:max-w-4xl lg:max-w-5xl' }"
  >
    <template #body>
      <div class="flex flex-col gap-4">
        <section
          class="rounded-xl border border-default bg-elevated/30 p-3 sm:p-4"
        >
          <TransactionsFilterSection
            label="Typ"
            :count="draft.types.length"
            @clear="draft.types = []"
          />
          <TransactionsTypeTiles
            v-model="draft.types"
            :types="TYPE_ORDER"
            multiple
            wide
          />
        </section>

        <div class="grid grid-cols-1 lg:grid-cols-[3fr_2fr] gap-4">
          <section
            class="rounded-xl border border-default bg-elevated/30 p-3 sm:p-4"
          >
            <TransactionsFilterSection
              label="Kategorie"
              :count="draft.categoryIds.length"
              @clear="draft.categoryIds = []"
            />
            <UiChipPicker
              v-model="draft.categoryIds"
              :groups="categoryGroups"
              :loading="categoriesStore.loading"
              :search-min="0"
              multiple
              search-placeholder="Szukaj kategorii..."
              :empty-text="
                categoryTypes.length
                  ? 'Brak kategorii'
                  : 'Wybrane typy nie mają kategorii'
              "
            />
          </section>

          <section
            class="rounded-xl border border-default bg-elevated/30 p-3 sm:p-4"
          >
            <TransactionsFilterSection
              label="Konta"
              :count="draft.accountIds.length"
              @clear="draft.accountIds = []"
            />
            <UiChipPicker
              v-model="draft.accountIds"
              :groups="accountGroups"
              :loading="accountsStore.loading"
              multiple
              search-placeholder="Szukaj konta lub banku..."
              empty-text="Brak kont"
            />
          </section>
        </div>
      </div>
    </template>

    <template #footer>
      <UiModalButtons
        label="Zastosuj"
        cancel-label="Wyczyść"
        :cancel-disabled="!draftCount"
        type="primary"
        @cancel="clear"
        @confirm="apply"
      >
        <template #label>
          Zastosuj
          <span
            v-if="draftCount"
            class="min-w-5 h-5 px-1.5 rounded-full text-xs font-semibold tabular-nums inline-flex items-center justify-center bg-black/20"
          >
            {{ draftCount }}
          </span>
        </template>
      </UiModalButtons>
    </template>
  </UModal>
</template>
