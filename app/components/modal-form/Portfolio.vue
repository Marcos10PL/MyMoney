<script setup lang="ts">
import type { FormState } from '~/utils/validation'
import { portfolioSchema, type PortfolioBody } from '#shared/schemas'

const { row } = defineProps<{
  row: Portfolio | null
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const state = reactive<FormState<typeof portfolioSchema>>({
  name: row?.name ?? '',
  description: row?.description ?? '',
})

const { loading, changed, onSubmit, formId } = useModalForm<PortfolioBody>(
  state,
  {
    save: (body) =>
      row
        ? $fetch(`/api/investments/portfolios/${row.id}`, {
            method: 'PUT',
            body,
          })
        : $fetch('/api/investments/portfolios', { method: 'POST', body }),
    success: row ? 'Portfel został zaktualizowany' : 'Portfel został dodany',
    error: row
      ? 'Nie udało się zaktualizować portfela'
      : 'Nie udało się dodać portfela',
    close: () => emit('close', true),
  }
)
</script>

<template>
  <UModal v-model:open="open" :title="row ? 'Edytuj portfel' : 'Dodaj portfel'">
    <template #body>
      <UForm
        :id="formId"
        :schema="portfolioSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UiInput
          v-model="state.name"
          :max-length="VALIDATION.NAME_MAX_LENGTH"
          name="name"
          label="Nazwa"
          placeholder="np. Poduszka finansowa"
          autofocus
        />
        <UiInput
          v-model="state.description"
          :max-length="VALIDATION.DESCRIPTION_MAX_LENGTH"
          name="description"
          label="Opis"
          placeholder="Krótki opis celu portfela..."
          :required="false"
        />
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
