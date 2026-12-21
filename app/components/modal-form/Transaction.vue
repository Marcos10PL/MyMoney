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

  type: row?.type ?? TRANSACTION_TYPES.EXPENSE,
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

const { loading, changed, onSubmit, formId } = useModalForm<TransactionBody>(
  state,
  {
    save: (body) =>
      row
        ? $fetch(`/api/transactions/${row.id}`, { method: 'PUT', body })
        : $fetch('/api/transactions', { method: 'POST', body }),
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
    items: categoriesStore.categories
      .filter((c) => c.type === categoryType.value)
      .sort((x, y) => y.usageCount - x.usageCount)
      .map((c) => ({ value: c.id, label: c.name })),
  },
])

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
            name="name"
            label="Nazwa"
            placeholder="Nazwa transakcji"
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

        <!-- the filters' box: bare chips would blend into the modal -->
        <UFormField
          name="accountId"
          :label="
            state.type === TRANSACTION_TYPES.TRANSFER ? 'Z konta' : 'Konto'
          "
          required
        >
          <UiChipPicker
            v-model="state.accountId"
            collapsible
            class="rounded-xl border border-default bg-elevated/30 p-3"
            :groups="accountGroups"
            :loading="accountsStore.loading"
            :disabled="isIncomingTransfer"
            search-placeholder="Szukaj konta lub banku..."
            empty-text="Brak kont"
            list-class="max-h-44"
          />
        </UFormField>

        <UFormField
          v-if="
            state.type === TRANSACTION_TYPES.TRANSFER && !isIncomingTransfer
          "
          name="toAccountId"
          label="Na konto"
          required
        >
          <UiChipPicker
            v-model="state.toAccountId"
            collapsible
            class="rounded-xl border border-default bg-elevated/30 p-3"
            :groups="toAccountGroups"
            :loading="accountsStore.loading"
            :disabled="isIncomingTransfer"
            search-placeholder="Szukaj konta lub banku..."
            empty-text="Brak kont"
            list-class="max-h-44"
          />
        </UFormField>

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
          name="counterparty"
          label="Kontrahent"
          placeholder="Nazwa kontrahenta"
          :required="true"
          :disabled="state.type === TRANSACTION_TYPES.LOAN_RETURNED"
        />

        <UFormField
          v-if="categoryType"
          name="categoryId"
          label="Kategoria"
          required
        >
          <UiChipPicker
            v-model="state.categoryId"
            collapsible
            class="rounded-xl border border-default bg-elevated/30 p-3"
            :groups="categoryGroups"
            :loading="categoriesStore.loading"
            search-placeholder="Szukaj kategorii..."
            empty-text="Brak kategorii"
            list-class="max-h-44"
          />
        </UFormField>

        <UiTextarea
          v-if="showDescription"
          v-model="state.description"
          name="description"
          label="Opis"
          placeholder="Opis transakcji"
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
