<script setup lang="ts">
import type { FormState } from '~/utils/validation'
import { assetSchema, type AssetBody } from '#shared/schemas'

const { row, type } = defineProps<{
  row: Asset | null
  type?: AppAssetType
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const state = reactive<FormState<typeof assetSchema>>({
  name: row?.name ?? '',
  type: row?.type ?? type ?? ASSET_TYPES.ETF,
  currency: row?.currency ?? DEFAULT_CURRENCY,
  description: row?.description ?? '',
})

const typeTiles = (Object.keys(ASSET_TYPE_META) as AppAssetType[]).map(
  (value) => ({
    value,
    label: ASSET_TYPE_META[value].label,
    icon: ASSET_TYPE_META[value].icon,
    boxStyle: assetTypeBox(value),
  })
)

const { loading, changed, onSubmit, formId } = useModalForm<AssetBody>(state, {
  save: (body) =>
    row
      ? $fetch(`/api/investments/assets/${row.id}`, { method: 'PUT', body })
      : $fetch('/api/investments/assets', { method: 'POST', body }),
  success: row ? 'Aktywo zostało zaktualizowane' : 'Aktywo zostało dodane',
  error: row
    ? 'Nie udało się zaktualizować aktywa'
    : 'Nie udało się dodać aktywa',
  close: () => emit('close', true),
})
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj aktywo' : 'Dodaj aktywo'"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="assetSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField name="type" label="Typ" required>
          <UiTiles
            v-model="state.type"
            :items="typeTiles"
            class="grid-cols-2 sm:grid-cols-3"
          />
        </UFormField>

        <UiInput
          v-model="state.name"
          :max-length="VALIDATION.NAME_MAX_LENGTH"
          name="name"
          label="Nazwa"
          placeholder="np. Obligacje EDO, Vanguard FTSE All-World"
          autofocus
        />

        <UiInput
          v-model="state.description"
          :max-length="VALIDATION.DESCRIPTION_MAX_LENGTH"
          name="description"
          label="Opis"
          placeholder="Krótki opis..."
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
