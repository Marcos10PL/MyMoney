<script setup lang="ts">
const { asset } = defineProps<{ asset: Asset }>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const mode = ref('keep')

const MODES = [
  {
    value: 'keep',
    label: 'Zachowaj transakcje',
    description: 'Należące do niego transakcje zostaną bez przypisanego aktywa',
  },
  {
    value: 'delete',
    label: 'Usuń transakcje kupna i sprzedaży',
    description: 'Salda kont zmienią się o kwoty usuniętych transakcji',
  },
]
const withTrades = computed(() => mode.value === 'delete')
const { loading, onSubmit } = useModalForm<boolean>(mode, {
  save: (value) =>
    $fetch(`/api/investments/assets/${asset.id}`, {
      method: 'DELETE',
      query: { withTrades: value },
    }),
  success: 'Aktywo zostało usunięte',
  error: 'Nie udało się usunąć aktywa',
  close: () => emit('close', true),
})
</script>

<template>
  <UModal
    v-model:open="open"
    :title="`Usunąć aktywo „${asset.name}”?`"
    :dismissible="!loading"
  >
    <template #body>
      <div class="space-y-4 text-sm">
        <p class="text-muted">
          Aktywo zostanie usunięte również z portfeli, razem z historią wycen.
          Tej operacji nie można cofnąć.
        </p>
        <URadioGroup
          v-model="mode"
          :items="MODES"
          variant="card"
          aria-label="Co zrobić z transakcjami"
        />
        <UiWarning v-if="withTrades"
          >Transakcje kupna i sprzedaży zostaną bezpowrotnie usunięte</UiWarning
        >
      </div>
    </template>
    <template #footer>
      <UiModalButtons
        :label="withTrades ? 'Usuń razem z transakcjami' : 'Usuń'"
        :loading
        type="error"
        @confirm="onSubmit({ data: withTrades })"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
