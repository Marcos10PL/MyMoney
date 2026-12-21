<script setup lang="ts">
import type { FormState } from '~/utils/validation'
import { transactionSchema, type TransactionBody } from '#shared/schemas'

const { row } = defineProps<{
  row: Transaction | null
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

type State = FormState<typeof transactionSchema>

const state = reactive<Partial<State>>({
  name: row?.name ?? '',
  accountId: row?.account?.id ?? undefined,
  categoryId: row?.category?.id ?? undefined,
  transactionId: row?.transaction?.id ?? undefined,

  toAccountId: row?.toAccount?.id ?? undefined,
  counterparty: row?.counterparty ?? '',

  // an adjustment never opens here (it changes through its account)
  type:
    (row?.type === TRANSACTION_TYPES.ADJUSTMENT ? undefined : row?.type) ??
    TRANSACTION_TYPES.EXPENSE,
  amount: row?.amount ? Number(row.amount) : undefined,
  description: row?.description ?? '',
  date: row?.date ?? todayIso(),
})

const categoriesStore = useCategoriesStore()
const accountsStore = useAccountsStore()
const accountGroups = useAccountGroups()

const toAccountGroups = computed(() =>
  accountGroups.value.map((g) => ({
    ...g,
    items: g.items.filter((i) => i.value !== state.accountId),
  }))
)

watch(
  () => state.accountId,
  (id) => {
    if (id && id === state.toAccountId) state.toAccountId = undefined
  }
)

const showDescription = ref(!!state.description)
categoriesStore.fetchCategories()
accountsStore.fetchAccounts()

// a new transaction before the opening: the opening balance already holds it
const beforeOpening = computed(() => {
  const opening = accountsStore.accounts.find(
    (a) => a.id === state.accountId
  )?.opening
  if (row || state.type === TRANSACTION_TYPES.TRANSFER) return
  if (!opening || !state.date || state.date >= opening.date) return
  const amount = state.amount ?? 0
  const delta =
    state.type && TRANSACTION_TYPE_VISUALS[state.type].sign === '+'
      ? amount
      : -amount
  return { date: opening.date, shifted: roundTo(opening.amount - delta) }
})
const shiftOpening = ref(false)

const { loading, changed, onSubmit, formId } = useModalForm<TransactionBody>(
  state,
  {
    save: (body) =>
      row
        ? $fetch(`/api/transactions/${row.id}`, { method: 'PUT', body })
        : $fetch('/api/transactions', {
            method: 'POST',
            body: {
              ...body,
              shiftOpening: !!beforeOpening.value && shiftOpening.value,
            },
          }),
    success: row
      ? 'Transakcja została zaktualizowana'
      : 'Transakcja została dodana',
    error: row
      ? 'Nie udało się zaktualizować transakcji'
      : 'Nie udało się dodać transakcji',
    close: () => emit('close', true),
  }
)

const isEdit = !!row

const isTransferAndEdit = computed(
  () => state.type === TRANSACTION_TYPES.TRANSFER && isEdit
)

const isIncomingTransfer = computed(
  () => isTransferAndEdit.value && !row?.toAccount?.id
)

const mapTransactionTypeToCategoryType = (
  transactionType?: Transaction['type']
): Category['type'] | undefined => {
  switch (transactionType) {
    case TRANSACTION_TYPES.EXPENSE:
      return CATEGORY_TYPES.EXPENSE
    case TRANSACTION_TYPES.INCOME:
      return CATEGORY_TYPES.INCOME
    default:
      return undefined
  }
}

// investments have their own form; an entry can't become a transfer
const FORM_TYPES: AppTransactionType[] = [
  TRANSACTION_TYPES.INCOME,
  TRANSACTION_TYPES.EXPENSE,
  TRANSACTION_TYPES.TRANSFER,
  TRANSACTION_TYPES.LOAN_GIVEN,
  TRANSACTION_TYPES.LOAN_RETURNED,
]
const formTypes = computed(() =>
  isEdit && !isTransferAndEdit.value
    ? FORM_TYPES.filter((t) => t !== TRANSACTION_TYPES.TRANSFER)
    : FORM_TYPES
)

const categoryType = computed(() =>
  mapTransactionTypeToCategoryType(state.type)
)

const categoryGroups = computed(() => [
  {
    items: categoryOptions(categoriesStore.categories, categoryType.value),
  },
])

const { openAccount, openCategory } = useModals()
const addAccount = async () => {
  const id = await pickAdded(accountGroups, () => openAccount({ row: null }))
  if (id) state.accountId = id
}
const addCategory = async () => {
  const id = await pickAdded(categoryGroups, () =>
    openCategory({ row: null, type: categoryType.value })
  )
  if (id) state.categoryId = id
}

watch(categoryType, (kind) => {
  if (!state.categoryId) return
  const category = categoriesStore.categories.find(
    (c) => c.id === state.categoryId
  )
  if (!kind || (category && category.type !== kind))
    state.categoryId = undefined
})

const amountClass = computed(() =>
  state.type ? TRANSACTION_TYPE_VISUALS[state.type].amount : ''
)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? 'Edytuj transakcję' : 'Dodaj transakcję'"
    :ui="{ content: 'sm:max-w-3xl' }"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="transactionSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <p v-if="isIncomingTransfer" class="text-sm text-muted">
          Wpływ z przelewu edytuje się od strony konta źródłowego.
        </p>

        <UFormField name="type" label="Typ" required>
          <TransactionsTypeTiles
            v-model="state.type"
            :types="formTypes"
            :disabled="isTransferAndEdit"
          />
        </UFormField>

        <UiAmountField
          v-model="state.amount"
          label="Kwota"
          :disabled="isIncomingTransfer"
          :amount-class="amountClass"
        />

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInput
            v-model="state.name"
            :max-length="VALIDATION.TRANSACTION_NAME_MAX_LENGTH"
            name="name"
            label="Nazwa"
            placeholder="np. Zakupy spożywcze"
            :disabled="isIncomingTransfer"
          />

          <UiDateField
            v-model="state.date"
            name="date"
            label="Data"
            required
            quick
            :disabled="isIncomingTransfer"
          />
        </div>

        <UiPickerField
          v-model="state.accountId"
          name="accountId"
          :label="
            state.type === TRANSACTION_TYPES.TRANSFER ? 'Z konta' : 'Konto'
          "
          add-label="Dodaj konto"
          empty-label="Dodaj pierwsze konto"
          :groups="accountGroups"
          :loading="accountsStore.loading"
          :disabled="isIncomingTransfer"
          search-placeholder="Szukaj konta lub instytucji..."
          @add="addAccount"
        />

        <template v-if="beforeOpening">
          <UiWarning>
            Data jest wcześniejsza niż saldo początkowe konta ({{
              formatDate(beforeOpening.date)
            }})
          </UiWarning>
          <UCheckbox
            v-model="shiftOpening"
            label="Przesuń saldo początkowe na dzień transakcji"
          >
            <template #description>
              Saldo z {{ formatDate(beforeOpening.date) }} pozostanie bez zmian,
              saldo początkowe wyniesie
              <UiAmount :value="beforeOpening.shifted" />
            </template>
          </UCheckbox>
        </template>

        <UiPickerField
          v-if="
            state.type === TRANSACTION_TYPES.TRANSFER && !isIncomingTransfer
          "
          v-model="state.toAccountId"
          name="toAccountId"
          label="Na konto"
          :groups="toAccountGroups"
          :loading="accountsStore.loading"
          search-placeholder="Szukaj konta lub instytucji..."
          empty-text="Brak kont"
        />

        <UFormField
          v-if="state.type === TRANSACTION_TYPES.LOAN_RETURNED"
          name="transactionId"
          label="Pożyczka"
          required
        >
          <TransactionsLoanSelect
            v-model="state.transactionId"
            class="w-full"
            clearable
            @select="
              (counterparty) => (state.counterparty = counterparty ?? '')
            "
          />
        </UFormField>

        <UiInput
          v-if="
            (state.transactionId &&
              state.type === TRANSACTION_TYPES.LOAN_RETURNED) ||
            state.type === TRANSACTION_TYPES.LOAN_GIVEN
          "
          v-model="state.counterparty"
          :max-length="VALIDATION.NAME_MAX_LENGTH"
          name="counterparty"
          label="Kontrahent"
          placeholder="np. Jan Kowalski"
          :required="true"
          :disabled="state.type === TRANSACTION_TYPES.LOAN_RETURNED"
        />

        <UiPickerField
          v-if="categoryType"
          v-model="state.categoryId"
          name="categoryId"
          label="Kategoria"
          add-label="Dodaj kategorię"
          empty-label="Dodaj pierwszą kategorię"
          :groups="categoryGroups"
          :loading="categoriesStore.loading"
          search-placeholder="Szukaj kategorii..."
          @add="addCategory"
        />

        <UiTextarea
          v-if="showDescription"
          v-model="state.description"
          :max-length="VALIDATION.DESCRIPTION_MAX_LENGTH"
          name="description"
          label="Opis"
          placeholder="Krótki opis..."
          :required="false"
          :rows="2"
          :disabled="isIncomingTransfer"
        />
        <UButton
          v-else-if="!isIncomingTransfer"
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
        :disabled="(!!row && !changed) || isIncomingTransfer"
        :label="row ? 'Zapisz' : 'Dodaj'"
        :loading="loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
