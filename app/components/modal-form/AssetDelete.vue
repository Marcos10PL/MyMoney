<script setup lang="ts">
const { asset } = defineProps<{ asset: Asset }>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const withTrades = ref(false)
const { loading, onSubmit } = useModalForm<boolean>(withTrades, {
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
    :title="`Usuń aktywo '${asset.name}'`"
    :dismissible="!loading"
  >
    <template #body>
      <div class="space-y-4 text-sm">
        <p class="text-muted">
          Zniknie też z portfeli i z historii wycen. Tej operacji nie można
          cofnąć.
        </p>
        <UCheckbox
          v-model="withTrades"
          label="Usuń też transakcje kupna i sprzedaży"
          :description="
            withTrades ? undefined : 'Bez tego zostaną, bez przypisanego aktywa'
          "
        />
        <p v-if="withTrades && asset.costBasis" class="text-warning">
          Salda kont zmienią się łącznie o
          {{ formatCurrency(asset.costBasis, { signed: true }) }}.
        </p>
      </div>
    </template>
    <template #footer>
      <UiModalButtons
        label="Usuń"
        :loading
        type="error"
        @confirm="onSubmit({ data: withTrades })"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
