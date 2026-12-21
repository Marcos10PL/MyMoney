<script setup lang="ts">
const { category } = defineProps<{ category: Category }>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useCategoriesStore()
const { openCategory } = useModals()

const count = category.transactionsCount
const targets = computed(() => [
  {
    items: categoryOptions(store.categories, category.type, category.id),
  },
])

const MODES = [
  {
    value: 'move',
    label: 'Przenieś transakcje',
    description: 'Trafią do innej kategorii tego samego typu',
  },
  {
    value: 'delete',
    label: 'Usuń transakcje',
    description: 'Salda kont zmienią się o kwoty usuniętych transakcji',
  },
]
const state = reactive<{ mode: string; moveTo?: string }>({ mode: 'move' })

const addTarget = async () => {
  const id = await pickAdded(targets, () =>
    openCategory({ row: null, type: category.type })
  )
  if (id) state.moveTo = id
}

const { loading, onSubmit } = useModalForm<typeof state>(state, {
  save: ({ mode, moveTo }) =>
    store.deleteCategory(
      category.id,
      !count ? {} : mode === 'move' ? { moveTo } : { withTransactions: true }
    ),
  success: 'Kategoria została usunięta',
  error: 'Nie udało się usunąć kategorii',
  close: () => emit('close', true),
})
const moving = computed(() => !!count && state.mode === 'move')
const onConfirm = () => {
  if (moving.value && !state.moveTo) return
  onSubmit({ data: { ...state } })
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Usunąć kategorię „${category.name}”?`"
    :dismissible="!loading"
  >
    <template #body>
      <div class="space-y-4 text-sm">
        <p class="text-muted">
          <template v-if="count">
            Kategoria ma {{ count }}
            {{ plural(count, ['transakcję', 'transakcje', 'transakcji']) }}.
            Przed usunięciem należy określić, co się z
            {{ plural(count, ['nią', 'nimi', 'nimi']) }} stanie.
          </template>
          Tej operacji nie można cofnąć.
        </p>
        <template v-if="count">
          <URadioGroup
            v-model="state.mode"
            :items="MODES"
            variant="card"
            aria-label="Co zrobić z transakcjami"
          />
          <UiWarning v-if="state.mode === 'delete'"
            >Transakcje tej kategorii zostaną bezpowrotnie usunięte</UiWarning
          >
          <UiPickerField
            v-if="moving"
            v-model="state.moveTo"
            name="moveTo"
            label="Przenieś do"
            add-label="Dodaj kategorię"
            empty-label="Dodaj kategorię"
            :groups="targets"
            :loading="store.loading"
            search-placeholder="Szukaj kategorii..."
            @add="addTarget"
          />
        </template>
      </div>
    </template>
    <template #footer>
      <UiModalButtons
        :label="
          moving
            ? 'Przenieś i usuń'
            : count
              ? 'Usuń razem z transakcjami'
              : 'Usuń'
        "
        :loading
        :disabled="moving && !state.moveTo"
        type="error"
        @confirm="onConfirm"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
