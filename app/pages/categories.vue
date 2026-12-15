<script setup lang="ts">
const store = useCategoriesStore()
const { showError } = useToasts()

const { openCategory, confirm } = useModals()

const search = ref('')
const categoryType = ref('')

const filteredCategories = computed(() => {
  const term = search.value.trim().toLowerCase()

  return store.categories.filter((category) => {
    const matchesSearch = category.name.toLowerCase().includes(term)

    const matchesType =
      !categoryType.value || category.type === categoryType.value

    return matchesSearch && matchesType
  })
})

const columns = createColumns<Category>(['name', 'type'], {
  name: { isSortable: true },
  type: {
    mapValue: (_value, row) => CATEGORY_TYPES_LABELS[row.type],
  },
})

const actionColumn = createActionColumn<Category>('Akcje', [
  {
    edit: true,
    onClick: (category) => openCategory({ row: category }),
  },
  {
    delete: true,
    onClick: (category) => confirmDelete(category),
  },
])

const openCreateModal = () => openCategory({ row: null })

const confirmDelete = (category: Category) =>
  confirm({
    title: `Usuń kategorię '${category.name}'.`,
    description:
      'Czy na pewno chcesz usunąć tę kategorię? Tej operacji nie można cofnąć.',
    successMessage: 'Kategoria została usunięta',
    errorMessage: 'Nie udało się usunąć kategorii',
    onConfirm: async () => {
      await store.deleteCategory(category.id)
    },
  })

onMounted(async () => {
  try {
    await store.fetchCategories()
  } catch {
    showError('Nie udało się pobrać kategorii')
  }
})
</script>

<template>
  <div>
    <SubHeader
      :title="`Kategorie (${store.categories.length})`"
      create-button
      create-label="Dodaj kategorię"
      :refresh-loading="store.loading"
      @create="openCreateModal"
      @refresh="store.fetchCategories({ force: true })"
    />

    <div class="my-4 flex flex-col sm:flex-row gap-2">
      <UInput
        v-model="search"
        placeholder="Szukaj po nazwie lub typie..."
        icon="i-lucide-search"
        class="w-full sm:max-w-xs"
      />
      <SelectsCategoryTypes
        v-model="categoryType"
        clearable
        class="w-full sm:w-xs"
      />
    </div>

    <UTable
      ref="table"
      :data="filteredCategories"
      :columns="[...columns, actionColumn]"
      :loading="store.loading"
      :empty="store.loading ? 'Ładowanie...' : 'Brak kategorii do wyświetlenia'"
    />
  </div>
</template>
