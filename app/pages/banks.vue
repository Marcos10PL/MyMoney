<script setup lang="ts">
const store = useBanksStore()
const { showError } = useToasts()

const { openBank, confirm } = useModals()

const search = ref('')

const filteredBanks = computed(() =>
  store.banks.filter((b) =>
    b.name.toLowerCase().includes(search.value.toLowerCase())
  )
)

const columns = createColumns<AppBank>(['name'], {
  name: { isSortable: true },
})

const actionColumn = createActionColumn<AppBank>('Akcje', [
  {
    edit: true,
    onClick: (bank) => openBank({ row: bank }),
  },
  {
    delete: true,
    onClick: (bank) => confirmDelete(bank),
  },
])

const openCreateModal = () => openBank({ row: null })

const confirmDelete = (bank: AppBank) =>
  confirm({
    title: `Usuń instytucję '${bank.name}'.`,
    description:
      'Czy na pewno chcesz usunąć tę instytucję finansową? Tej operacji nie można cofnąć.',
    successMessage: 'Instytucja finansowa została usunięta',
    errorMessage: 'Nie udało się usunąć instytucji finansowej',
    onConfirm: async () => {
      await store.deleteBank(bank.id)
    },
  })

onMounted(async () => {
  try {
    await store.fetchBanks()
  } catch {
    showError('Nie udało się pobrać listy instytucji finansowych')
  }
})
</script>

<template>
  <div>
    <SubHeader
      :title="`Instytucje finansowe (${store.banks.length})`"
      create-button
      create-label="Dodaj instytucję finansową"
      :refresh-loading="store.loading"
      @create="openCreateModal"
      @refresh="store.fetchBanks({ force: true })"
    />

    <div class="my-4">
      <UInput
        v-model="search"
        placeholder="Szukaj po nazwie..."
        icon="i-lucide-search"
        class="w-full md:max-w-xs"
      />
    </div>

    <UTable
      ref="table"
      :data="filteredBanks"
      :columns="[...columns, actionColumn]"
      :loading="store.loading"
      :empty="
        store.loading
          ? 'Ładowanie...'
          : 'Brak instytucji finansowych do wyświetlenia'
      "
    />
  </div>
</template>
