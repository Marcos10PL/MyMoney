<script setup lang="ts">
import type { FormState } from '~/utils/validation'
import { accountSchema, type AccountBody } from '#shared/schemas'

const { row, bankId, type } = defineProps<{
  row: Account | null
  bankId?: string
  type?: AppAccountType
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useAccountsStore()
const state = reactive<FormState<typeof accountSchema>>({
  bankId: row ? row.bank?.id : bankId,
  name: row?.name ?? '',
  description: row?.description ?? '',
  type: row?.type ?? type ?? ACCOUNT_TYPES.BANK,
  isActive: row?.isActive ?? true,
  endDate: row?.endDate ?? '',
  openingBalance: row?.opening?.amount,
  openingDate: row?.opening?.date ?? todayIso(),
})

const typeTiles = (Object.keys(ACCOUNT_TYPES_LABELS) as AppAccountType[]).map(
  (value) => ({
    value,
    label: ACCOUNT_TYPES_LABELS[value],
    ...ACCOUNT_TYPE_VISUALS[value],
  })
)

const { loading, changed, onSubmit, formId } = useModalForm<AccountBody>(
  state,
  {
    save: (data) => {
      // cleared: the opening goes away
      const body = { ...data, openingBalance: data.openingBalance ?? null }
      return row ? store.updateAccount(row.id, body) : store.createAccount(body)
    },
    success: row ? 'Konto zostało zaktualizowane' : 'Konto zostało dodane',
    error: row
      ? 'Nie udało się zaktualizować konta'
      : 'Nie udało się dodać konta',
    close: () => emit('close', true),
  }
)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj konto' : 'Dodaj konto'"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="accountSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField name="type" label="Typ" required>
          <UiTiles
            v-model="state.type"
            :items="typeTiles"
            class="grid-cols-2 sm:grid-cols-4"
          />
        </UFormField>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInput
            v-model="state.name"
            :max-length="VALIDATION.NAME_MAX_LENGTH"
            name="name"
            label="Nazwa"
            placeholder="np. Konto oszczędnościowe"
            autofocus
          />

          <UFormField name="bankId" label="Instytucja">
            <AccountsBankSelect
              v-model="state.bankId"
              clearable
              class="w-full"
            />
          </UFormField>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInputNumber
            v-model="state.openingBalance"
            name="openingBalance"
            label="Saldo początkowe"
            placeholder="0,00"
            :required="false"
            :min="-VALIDATION.TRANSACTION_AMOUNT_MAX"
            :max="VALIDATION.TRANSACTION_AMOUNT_MAX"
            :format-options="{
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }"
          />

          <UiDateField
            v-model="state.openingDate"
            name="openingDate"
            label="Na dzień"
            :disabled="!state.openingBalance"
          />
        </div>

        <UiTextarea
          v-model="state.description"
          :max-length="VALIDATION.DESCRIPTION_MAX_LENGTH"
          name="description"
          label="Opis"
          placeholder="Oprocentowanie, warunki, numer konta..."
          :required="false"
          :rows="3"
        />

        <UiDateField
          v-model="state.endDate"
          name="endDate"
          label="Data zakończenia"
          hint="np. koniec lokaty"
          clearable
          :with-max="false"
        />

        <USwitch
          v-model="state.isActive"
          name="isActive"
          label="Aktywne"
          description="Nieaktywne konto jest ukrywane, ale jego transakcje i saldo nadal są uwzględniane w statystykach."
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
