<script setup lang="ts">
import {
  portfolioSectionSchema,
  type PortfolioSectionBody,
} from '#shared/schemas'

const { portfolioId, row } = defineProps<{
  portfolioId: string
  row: PortfolioSection | null
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const state = reactive<PortfolioSectionBody>({
  name: row ? sectionName(row) : '',
  targetPercent: row?.targetPercent ?? null,
  maxDeviation: row?.maxDeviation ?? null,
})

const base = `/api/investments/portfolios/${portfolioId}/sections`
const { loading, changed, onSubmit, formId } =
  useModalForm<PortfolioSectionBody>(state, {
    save: (body) =>
      $fetch(row ? `${base}/${row.id}` : base, {
        method: row ? 'PUT' : 'POST',
        body,
      }),
    success: row ? 'Grupa została zaktualizowana' : 'Grupa została dodana',
    error: row
      ? 'Nie udało się zaktualizować grupy'
      : 'Nie udało się dodać grupy',
    close: () => emit('close', true),
  })

const percentFormat = {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
}
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj grupę' : 'Nowa grupa'"
    description="Kilka kont lub aktywów z jednym wspólnym celem, np. „Poduszka” albo „Akcje”."
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="portfolioSectionSchema"
        :state="state"
        :validate-on="['input', 'change']"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UiInput
          v-model="state.name"
          :max-length="VALIDATION.NAME_MAX_LENGTH"
          name="name"
          label="Nazwa"
          placeholder="np. Akcje, Obligacje, Poduszka"
          autofocus
        />
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <UiInputNumber
            v-model="state.targetPercent"
            name="targetPercent"
            label="Cel %"
            :required="false"
            :min="0"
            :max="100"
            :format-options="percentFormat"
            placeholder="np. 30"
          />
          <UiInputNumber
            v-model="state.maxDeviation"
            name="maxDeviation"
            label="Maks. odchylenie (p.p.)"
            :required="false"
            :min="0"
            :max="100"
            :format-options="percentFormat"
            placeholder="np. 5"
          />
        </div>
        <p v-if="!row" class="flex gap-2 text-sm text-muted">
          <UIcon name="i-lucide-info" class="size-4 shrink-0 mt-0.5" />
          Dodawanie kont i aktywów odbywa się z poziomu tabeli składu portfela.
        </p>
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
