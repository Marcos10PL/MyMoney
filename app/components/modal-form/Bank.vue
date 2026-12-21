<script setup lang="ts">
import { bankSchema, type BankBody } from '#shared/schemas'

const { row } = defineProps<{
  row: AppBank | null
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useBanksStore()

const state = reactive<BankBody>({ name: row?.name ?? '' })

const { loading, changed, onSubmit, formId } = useModalForm<BankBody>(state, {
  save: (data) =>
    row ? store.updateBank(row.id, data) : store.createBank(data),
  success: row
    ? 'Instytucja finansowa została zaktualizowana'
    : 'Instytucja finansowa została dodana',
  error: row
    ? 'Nie udało się zaktualizować instytucji finansowej'
    : 'Nie udało się dodać instytucji finansowej',
  close: () => emit('close', true),
})
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj instytucję finansową' : 'Dodaj instytucję finansową'"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="bankSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UiInput
          v-model="state.name"
          name="name"
          label="Nazwa"
          placeholder="Nazwa instytucji finansowej"
          autofocus
        />
      </UForm>
    </template>
    <template #footer>
      <UiModalButtons
        :form="formId"
        :disabled="!!row && !changed"
        :label="row ? 'Zapisz' : 'Dodaj'"
        :loading="store.loading || loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
