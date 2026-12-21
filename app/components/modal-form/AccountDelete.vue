<script setup lang="ts">
const { account } = defineProps<{ account: Account }>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const store = useAccountsStore()
const { showSuccess, showError } = useToasts()

const impact = ref<AccountTransferImpact[]>()
onMounted(async () => {
  try {
    impact.value = (await $fetch(`/api/accounts/${account.id}/transfers`)).data
  } catch {
    // the server refuses a delete that would need the choice anyway
    impact.value = []
  }
})
const hasTransfers = computed(() => !!impact.value?.length)

const busy = ref<'deactivate' | 'delete'>()
const run = async (
  kind: 'deactivate' | 'delete',
  action: () => Promise<unknown>,
  success: string,
  error: string
) => {
  busy.value = kind
  try {
    await action()
    showSuccess(success)
    emit('close', true)
  } catch (e) {
    showError(errorMessage(e, error))
    busy.value = undefined
  }
}

const deactivate = () =>
  run(
    'deactivate',
    () =>
      store.updateAccount(account.id, {
        bankId: account.bank?.id ?? null,
        name: account.name,
        description: account.description,
        type: account.type,
        isActive: false,
        endDate: account.endDate,
      }),
    'Konto zostało oznaczone jako nieaktywne',
    'Nie udało się oznaczyć konta jako nieaktywne'
  )

const remove = () =>
  run(
    'delete',
    () => store.deleteAccount(account.id, hasTransfers.value),
    'Konto zostało usunięte',
    'Nie udało się usunąć konta'
  )
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Usunąć konto „${account.name}”?`"
    :dismissible="!busy"
  >
    <template #body>
      <div class="space-y-3 text-sm">
        <UiSkeletonText v-if="!impact" class="text-sm" width="w-72" />
        <template v-else-if="hasTransfers">
          <p class="text-muted">
            Konto ma przelewy z innymi kontami. Usunięte razem z nim zmienią ich
            salda:
          </p>
          <ul class="space-y-1">
            <li
              v-for="other in impact"
              :key="other.id"
              class="flex justify-between gap-3"
            >
              <span class="truncate">{{ other.name }}</span>
              <UiAmount
                :value="other.change"
                :options="{ signed: true }"
                :class="netClass(other.change)"
              />
            </li>
          </ul>
          <p class="text-muted">Tej operacji nie można cofnąć.</p>
          <p v-if="account.isActive" class="text-muted">
            Konto nieaktywne przestaje być pokazywane w aplikacji. Historia i
            salda pozostają bez zmian.
          </p>
        </template>
        <p v-else class="text-muted">
          Wszystkie transakcje tego konta zostaną usunięte. Tej operacji nie
          można cofnąć.
        </p>
      </div>
    </template>
    <template #footer>
      <UiModalButtons label="" type="error">
        <UButton
          variant="subtle"
          color="neutral"
          :disabled="!!busy"
          size="lg"
          block
          @click="open = false"
        >
          Anuluj
        </UButton>
        <UButton
          color="error"
          :variant="hasTransfers && account.isActive ? 'soft' : 'solid'"
          :loading="busy === 'delete'"
          :disabled="!impact || busy === 'deactivate'"
          size="lg"
          block
          @click="remove"
        >
          {{ hasTransfers ? 'Usuń razem z przelewami' : 'Usuń' }}
        </UButton>
        <UButton
          v-if="hasTransfers && account.isActive"
          :loading="busy === 'deactivate'"
          :disabled="busy === 'delete'"
          size="lg"
          block
          @click="deactivate"
        >
          Oznacz jako nieaktywne
        </UButton>
      </UiModalButtons>
    </template>
  </UModal>
</template>
