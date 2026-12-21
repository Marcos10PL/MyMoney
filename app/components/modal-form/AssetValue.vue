<script setup lang="ts">
import { assetSnapshotSchema, type AssetSnapshotBody } from '#shared/schemas'

const { assetId, row = null } = defineProps<{
  assetId: string
  row?: AssetSnapshot | null
}>()
const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const state = reactive<Partial<AssetSnapshotBody>>({
  value: row?.value,
  date: row?.date ?? todayIso(),
})

const { loading, changed, onSubmit, formId } = useModalForm<AssetSnapshotBody>(
  state,
  {
    save: (body) =>
      row
        ? $fetch(`/api/investments/assets/${assetId}/snapshots/${row.id}`, {
            method: 'PUT',
            body,
          })
        : $fetch(`/api/investments/assets/${assetId}/snapshots`, {
            method: 'POST',
            body,
          }),
    success: row ? 'Pomiar został zaktualizowany' : 'Pomiar został zapisany',
    error: row
      ? 'Nie udało się zaktualizować pomiaru'
      : 'Nie udało się zapisać pomiaru',
    close: () => emit('close', true),
  }
)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj pomiar' : 'Nowy pomiar wartości rynkowej'"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="assetSnapshotSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UiInputNumber
          v-model="state.value"
          name="value"
          label="Wartość rynkowa (PLN)"
          :min="0"
          :max="VALIDATION.TRANSACTION_AMOUNT_MAX"
          :step="100"
          placeholder="0,00"
          :format-options="{
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          }"
          required
        />
        <UiDateField v-model="state.date" name="date" label="Data pomiaru" />
      </UForm>
    </template>
    <template #footer>
      <UiModalButtons
        :form="formId"
        :disabled="!!row && !changed"
        label="Zapisz"
        :loading="loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
