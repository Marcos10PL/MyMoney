<script setup lang="ts">
const { category } = defineProps<{ category: Category }>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useCategoriesStore()

const count = category.transactionsCount
const targets = computed(() =>
  store.categories
    .filter((c) => c.type === category.type && c.id !== category.id)
    .sort((x, y) => y.usageCount - x.usageCount)
    .map((c) => ({ value: c.id, label: c.name }))
)

const moveTo = ref<string>()
const { loading, onSubmit } = useModalForm<string | undefined>(moveTo, {
  save: (target) => store.deleteCategory(category.id, target),
  success: 'Kategoria została usunięta',
  error: 'Nie udało się usunąć kategorii',
  close: () => emit('close', true),
})
const onConfirm = () => {
  if (count && !moveTo.value) return
  onSubmit({ data: count ? moveTo.value : undefined })
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Usuń kategorię '${category.name}'`"
    :dismissible="!loading"
  >
    <template #body>
      <div class="space-y-4 text-sm">
        <template v-if="count">
          <p class="text-muted">
            Ta kategoria ma {{ count }}
            {{ plural(count, ['transakcję', 'transakcje', 'transakcji']) }}.
            Wybierz, do której kategorii je przenieść.
          </p>
          <UFormField v-if="targets.length" label="Przenieś do" required>
            <UiChipPicker
              v-model="moveTo"
              collapsible
              class="rounded-xl border border-default bg-elevated/30 p-3"
              :groups="[{ items: targets }]"
              :loading="store.loading"
              search-placeholder="Szukaj kategorii..."
              empty-text="Brak kategorii"
              list-class="max-h-44"
            />
          </UFormField>
          <p v-if="!targets.length" class="text-warning">
            Nie ma innej kategorii tego typu. Najpierw dodaj kategorię, do
            której trafią te transakcje.
          </p>
        </template>
        <p v-else class="text-muted">
          Kategoria nie ma transakcji. Tej operacji nie można cofnąć.
        </p>
      </div>
    </template>
    <template #footer>
      <UiModalButtons
        :label="count ? 'Przenieś i usuń' : 'Usuń'"
        :loading
        :disabled="!!count && !moveTo"
        type="error"
        @confirm="onConfirm"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
