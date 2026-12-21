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

const { openAsset, openAccount } = useModals()
const addAsset = async () => {
  const id = await pickAdded(assetGroups, async () => {
    if (!(await openAsset({ row: null }))) return false
    await assetsStore.fetchAssets({ force: true })
    return true
  })
  if (id) state.assetId = id
}
const addAccount = async () => {
  const id = await pickAdded(accountGroups, () => openAccount({ row: null }))
  if (id) state.accountId = id
}

const isEdit = !!row

const state = reactive<Partial<State>>({
  assetId: preselectedAssetId ?? undefined,
  accountId: row ? (row.account?.id ?? OUTSIDE_APP) : undefined,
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
// a trade from outside the app: no account, so the picker steps aside
const isOutside = computed({
  get: () => state.accountId === OUTSIDE_APP,
  set: (on) => (state.accountId = on ? OUTSIDE_APP : undefined),
})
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

// off: the field empties, its placeholder says why (as the gain weight)
const shownValue = computed({
  get: () => (saveValuation.value ? marketValue.value : undefined),
  set: (v) => (marketValue.value = v ?? undefined),
})

const valuationHelp = computed(() => {
  if (!saveValuation.value) return undefined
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
          ? 'Transakcja sprzedaży została dodana'
          : 'Transakcja zakupu została dodana',
    error: isEdit
      ? 'Nie udało się zaktualizować transakcji'
      : 'Nie udało się dodać transakcji',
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

        <USwitch
          v-model="isOutside"
          label="Spoza aplikacji"
          :description="
            isSell
              ? 'Sprzedaż zmniejszy wkład, a saldo żadnego konta się nie zmieni'
              : 'Zakup zwiększy wkład, a saldo żadnego konta się nie zmieni'
          "
        />

        <UiAmountField
          v-model="state.amount"
          :label="isSell ? 'Kwota sprzedaży' : 'Koszt zakupu'"
          :hint="isOutside ? undefined : isSell ? 'na konto' : 'z konta'"
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInput
            v-model="state.name"
            :max-length="VALIDATION.TRANSACTION_NAME_MAX_LENGTH"
            name="name"
            label="Nazwa"
            :placeholder="defaultName || 'np. Zakup obligacji'"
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
        <UiPickerField
          v-model="state.assetId"
          name="assetId"
          label="Aktywo"
          add-label="Dodaj aktywo"
          empty-label="Dodaj pierwsze aktywo"
          :groups="assetGroups"
          :loading="assetsStore.loading"
          :disabled="isEdit && !!preselectedAssetId"
          search-placeholder="Szukaj aktywa..."
          @add="addAsset"
        />

        <UiPickerField
          v-if="!isOutside"
          v-model="state.accountId"
          name="accountId"
          :label="isSell ? 'Na konto' : 'Z konta'"
          add-label="Dodaj konto"
          empty-label="Dodaj pierwsze konto"
          :groups="accountGroups"
          :loading="accountsStore.loading"
          search-placeholder="Szukaj konta lub instytucji..."
          @add="addAccount"
        />

        <!-- a new trade can value the asset at once, to correct by hand -->
        <UFormField v-if="!isEdit" :help="valuationHelp">
          <template #label>
            <span class="flex items-center gap-1">
              Nowa wycena
              <!-- -my-1: the 24px button must not stretch the label line -->
              <UiInfoPopover
                description="Łączna wartość posiadanego aktywa po transakcji"
                variant="ghost"
                size="xs"
                align="start"
                class="-my-1"
              />
            </span>
          </template>
          <template #hint>
            <USwitch
              v-model="saveValuation"
              size="sm"
              aria-label="Zapisz wycenę"
            />
          </template>
          <UInputNumber
            v-model="shownValue"
            :disabled="!saveValuation"
            :min="0"
            :max="VALIDATION.TRANSACTION_AMOUNT_MAX"
            :increment="false"
            :decrement="false"
            :step-snapping="false"
            :placeholder="
              saveValuation ? '0,00' : 'Wycena aktywa pozostanie bez zmian'
            "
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
          :max-length="VALIDATION.DESCRIPTION_MAX_LENGTH"
          name="description"
          label="Opis"
          placeholder="Krótki opis..."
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
