<script setup lang="ts">
import type { FormState } from '~/utils/validation'
import { investmentBuySchema, type InvestmentBuyBody } from '~/schemas'

const { preselectedAssetId, row } = defineProps<{
  preselectedAssetId?: string | null
  row?: AssetPurchase | null
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

type State = FormState<typeof investmentBuySchema>

const assetsStore = useAssetsStore()
const accountsStore = useAccountsStore()
onMounted(() => {
  assetsStore.fetchAssets()
  accountsStore.fetchAccounts()
})
const assetGroups = useAssetGroups()
const accountGroups = useAccountGroups()

const isEdit = !!row

const state = reactive<Partial<State>>({
  assetId: preselectedAssetId ?? undefined,
  accountId: row?.account?.id ?? undefined,
  amount: row?.amount ? Number(row.amount) : undefined,
  date: row?.date ?? todayIso(),
  name: row?.name ?? '',
  description: row?.description ?? '',
  type:
    row?.type === TRANSACTION_TYPES.INVESTMENT_SELL
      ? TRANSACTION_TYPES.INVESTMENT_SELL
      : TRANSACTION_TYPES.INVESTMENT_BUY,
})
const showDescription = ref(!!state.description)

const isSell = computed(() => state.type === TRANSACTION_TYPES.INVESTMENT_SELL)
const selectedAsset = computed(() =>
  assetsStore.assets.find((a) => a.id === state.assetId)
)

const defaultName = computed(() =>
  selectedAsset.value
    ? `${isSell.value ? 'Sprzedaż' : 'Zakup'} ${selectedAsset.value.name}`
    : ''
)

if (!isEdit) state.name = defaultName.value
watch(defaultName, (name, previous) => {
  if (!isEdit && state.name === previous) state.name = name
})

const suggestedMarketValue = computed(() => {
  const asset = selectedAsset.value
  if (!asset) return undefined
  const amount = state.amount ?? 0
  return isSell.value
    ? Math.max(0, asset.currentValue - amount)
    : asset.currentValue + amount
})
const marketValue = ref(suggestedMarketValue.value)
watch(suggestedMarketValue, (v) => (marketValue.value = v))

const saveValuation = ref(true)

const valuationHelp = computed(() => {
  if (!saveValuation.value) return 'Wycena aktywa pozostanie bez zmian'
  const asset = selectedAsset.value
  const before =
    asset && marketValue.value !== asset.currentValue
      ? `, poprzednia: ${formatCurrency(asset.currentValue)}`
      : ''
  return `Zapisana z datą transakcji${before}`
})

const typeItems = (
  [
    [TRANSACTION_TYPES.INVESTMENT_BUY, 'Zakup'],
    [TRANSACTION_TYPES.INVESTMENT_SELL, 'Sprzedaż'],
  ] as const
).map(([value, label]) => ({
  value,
  label,
  icon: TRANSACTION_TYPE_VISUALS[value].icon,
  box: TRANSACTION_TYPE_VISUALS[value].box,
}))

const { loading, changed, onSubmit, formId } = useModalForm<InvestmentBuyBody>(
  state,
  {
    save: (data) => {
      const body = { ...data, name: data.name || defaultName.value }
      return row
        ? $fetch(`/api/transactions/${row.id}`, { method: 'PUT', body })
        : $fetch('/api/transactions', {
            method: 'POST',
            body: {
              ...body,
              marketValue: saveValuation.value
                ? (marketValue.value ?? null)
                : null,
            },
          })
    },
    success: () =>
      isEdit
        ? 'Transakcja została zaktualizowana'
        : isSell.value
          ? 'Sprzedaż aktywa została zapisana'
          : 'Zakup aktywa został zapisany',
    error: isEdit
      ? 'Nie udało się zaktualizować transakcji'
      : 'Nie udało się zapisać transakcji',
    close: () => emit('close', true),
  }
)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="
      isEdit ? 'Edytuj transakcję inwestycyjną' : 'Transakcja inwestycyjna'
    "
    :ui="{ content: 'sm:max-w-3xl' }"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="investmentBuySchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <UFormField name="type" label="Typ" required>
          <UiTiles
            v-model="state.type"
            :items="typeItems"
            :disabled="isEdit"
            class="grid-cols-2"
          />
        </UFormField>

        <UiAmountField
          v-model="state.amount"
          label="Kwota"
          :hint="isSell ? 'na konto' : 'z konta'"
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInput
            v-model="state.name"
            name="name"
            label="Nazwa"
            :placeholder="defaultName || 'Nazwa transakcji'"
          />

          <UiDateField
            v-model="state.date"
            name="date"
            label="Data"
            required
            quick
          />
        </div>

        <!-- a trade left without an asset (it was deleted) can get another -->
        <UFormField name="assetId" label="Aktywo" required>
          <UiChipPicker
            v-model="state.assetId"
            collapsible
            class="rounded-xl border border-default bg-elevated/30 p-3"
            :groups="assetGroups"
            :loading="assetsStore.loading"
            :disabled="isEdit && !!preselectedAssetId"
            search-placeholder="Szukaj aktywa..."
            empty-text="Brak aktywów"
            list-class="max-h-44"
          />
        </UFormField>

        <UFormField
          name="accountId"
          :label="isSell ? 'Na konto' : 'Z konta'"
          required
        >
          <UiChipPicker
            v-model="state.accountId"
            collapsible
            class="rounded-xl border border-default bg-elevated/30 p-3"
            :groups="accountGroups"
            :loading="accountsStore.loading"
            search-placeholder="Szukaj konta lub banku..."
            empty-text="Brak kont"
            list-class="max-h-44"
          />
        </UFormField>

        <!-- a new trade can value the asset at once, to correct by hand -->
        <UFormField v-if="!isEdit" label="Nowa wycena" :help="valuationHelp">
          <template #hint>
            <USwitch
              v-model="saveValuation"
              size="sm"
              aria-label="Zapisz wycenę"
            />
          </template>
          <UInputNumber
            v-model="marketValue"
            :disabled="!saveValuation"
            :min="0"
            :max="VALIDATION.TRANSACTION_AMOUNT_MAX"
            :increment="false"
            :decrement="false"
            :step-snapping="false"
            placeholder="0,00"
            locale="pl-PL"
            class="w-full"
            :format-options="{
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }"
          />
        </UFormField>

        <UiTextarea
          v-if="showDescription"
          v-model="state.description"
          name="description"
          label="Opis"
          placeholder="Notatka..."
          :required="false"
          :rows="2"
        />
        <UButton
          v-else
          label="Dodaj opis"
          icon="i-lucide-plus"
          variant="link"
          color="neutral"
          class="px-0"
          @click="showDescription = true"
        />
      </UForm>
    </template>
    <template #footer>
      <UiModalButtons
        :form="formId"
        :disabled="!!row && !changed"
        :label="isEdit ? 'Zapisz' : isSell ? 'Zapisz sprzedaż' : 'Zapisz zakup'"
        :loading="loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
