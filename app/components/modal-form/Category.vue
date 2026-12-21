<script setup lang="ts">
import { categorySchema, type CategoryBody } from '#shared/schemas'

const { row, type } = defineProps<{
  row: Category | null
  type?: AppCategoryType
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useCategoriesStore()

const state = reactive<CategoryBody>({
  name: row?.name ?? '',
  type: row?.type ?? type ?? CATEGORY_TYPES.EXPENSE,
})

const { loading, changed, onSubmit, formId } = useModalForm<CategoryBody>(
  state,
  {
    save: (data) =>
      row ? store.updateCategory(row.id, data) : store.createCategory(data),
    success: row
      ? 'Kategoria została zaktualizowana'
      : 'Kategoria została dodana',
    error: row
      ? 'Nie udało się zaktualizować kategorii'
      : 'Nie udało się dodać kategorii',
    close: () => emit('close', true),
  }
)

const typeTiles = [CATEGORY_TYPES.EXPENSE, CATEGORY_TYPES.INCOME].map(
  (value) => ({
    value,
    label: CATEGORY_TYPES_LABELS[value],
    icon: TRANSACTION_TYPE_VISUALS[value].icon,
    box: TRANSACTION_TYPE_VISUALS[value].box,
  })
)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj kategorię' : 'Dodaj kategorię'"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="categorySchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UiInput
          v-model="state.name"
          :max-length="VALIDATION.NAME_MAX_LENGTH"
          name="name"
          label="Nazwa"
          placeholder="np. Zakupy, Transport"
          autofocus
        />

        <UFormField name="type" label="Typ" required>
          <UiTiles
            v-model="state.type"
            :items="typeTiles"
            :disabled="!!row"
            class="grid-cols-2"
          />
        </UFormField>
      </UForm>
    </template>
    <template #footer>
      <UiModalButtons
        :form="formId"
        :disabled="!!row && !changed"
        :label="row ? 'Zapisz' : 'Dodaj'"
        :loading="loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
