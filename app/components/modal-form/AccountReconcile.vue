<script setup lang="ts">
import type { FormState } from '~/utils/validation'
import { reconcileSchema, type ReconcileBody } from '#shared/schemas'

// row: the reconcile to change, by reconciling that day again
const { account, row } = defineProps<{
  account: Account
  row?: Transaction | null
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useAccountsStore()

const state = reactive<Partial<FormState<typeof reconcileSchema>>>({
  balance: undefined,
  date: row?.date ?? todayIso(),
  replaceId: row?.id,
})

// the app's balance at the end of the chosen day, without its reconciles
const booked = ref<number | null>(null)
const entered = ref<number>()
const fetching = ref(false)
// a change starts from the balance entered then: nothing to edit before it
const preparing = computed(
  () => !!row && entered.value === undefined && fetching.value
)
const loadBooked = async (date: string | undefined) => {
  booked.value = null
  if (!date) return
  fetching.value = true
  try {
    const res = await $fetch(`/api/accounts/${account.id}/balance`, {
      query: { date, exclude: row?.id },
    })
    if (date !== state.date) return
    booked.value = res.data.balance
    // the real balance as it was entered then
    if (row && entered.value === undefined) {
      entered.value = res.data.reconciled
      state.balance = entered.value
    }
  } catch {
    // the server books the difference on its own anyway
  } finally {
    fetching.value = false
  }
}
watch(() => state.date, loadBooked, { immediate: true })

const difference = computed(() =>
  state.balance == null || booked.value == null
    ? null
    : roundTo(state.balance - booked.value)
)

// the balance comes after opening: compare with what was entered then
const changed = computed(
  () => state.balance !== entered.value || state.date !== row?.date
)

const { loading, onSubmit, formId } = useModalForm<ReconcileBody>(state, {
  save: async (body) => {
    await $fetch(`/api/accounts/${account.id}/reconcile`, {
      method: 'POST',
      body,
    })
    await Promise.all([store.fetchAccounts({ force: true }), refreshNuxtData()])
  },
  success: () => {
    if (!row && !account.opening) return 'Saldo zostało zapisane'
    if (difference.value === 0) return 'Saldo jest zgodne z rzeczywistym stanem'
    return row ? 'Korekta została zaktualizowana' : 'Saldo zostało wyrównane'
  },
  error: row
    ? 'Nie udało się zaktualizować korekty'
    : 'Nie udało się wyrównać salda',
  close: () => emit('close', true),
})
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Wyrównaj saldo „${account.name}”`"
    description="Różnica między saldem rzeczywistym a saldem w aplikacji zostanie zapisana jako korekta salda."
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="reconcileSchema"
        :state="state"
        class="space-y-4"
        @submit="onSubmit"
      >
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <UiInputNumber
            v-model="state.balance"
            name="balance"
            label="Saldo rzeczywiste"
            placeholder="0,00"
            :disabled="preparing"
            autofocus
            :min="-VALIDATION.TRANSACTION_AMOUNT_MAX"
            :max="VALIDATION.TRANSACTION_AMOUNT_MAX"
            :format-options="{
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }"
          />

          <UiDateField
            v-model="state.date"
            name="date"
            label="Na dzień"
            required
            :disabled="preparing"
            quick
          />
        </div>

        <dl class="rounded-lg bg-mm-inset p-3 text-sm space-y-1.5">
          <div class="flex justify-between gap-4">
            <dt class="text-muted">Saldo w aplikacji</dt>
            <dd class="font-medium text-highlighted">
              <UiAmount
                v-if="booked != null"
                :value="booked"
                :options="{ includeZero: true }"
              />
              <UiSkeletonText v-else width="w-20" inset />
            </dd>
          </div>
          <div class="flex justify-between gap-4">
            <dt class="text-muted">Korekta</dt>
            <dd class="font-medium" :class="netClass(difference ?? 0)">
              <UiAmount
                v-if="difference != null"
                :value="difference"
                :options="{ includeZero: true, signed: true }"
              />
              <template v-else>–</template>
            </dd>
          </div>
        </dl>
      </UForm>
    </template>
    <template #footer>
      <UiModalButtons
        :form="formId"
        :label="row ? 'Zapisz' : 'Wyrównaj'"
        :disabled="preparing || (!!row && !changed)"
        :loading="loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
