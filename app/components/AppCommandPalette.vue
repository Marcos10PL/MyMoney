<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'

const { addTransaction } = useModals()

const uiStore = useUiStore()
const { commandPaletteOpen: open, hideAmounts } = storeToRefs(uiStore)

defineShortcuts({
  meta_k: () => {
    open.value = !open.value
  },
})

const go = (to: string) => () => {
  open.value = false
  navigateTo(to)
}

const groups = computed<CommandPaletteGroup<CommandPaletteItem>[]>(() => [
  {
    id: 'actions',
    label: 'Akcje',
    items: [
      {
        label: 'Dodaj transakcję',
        icon: 'i-lucide-plus',
        onSelect: () => {
          open.value = false
          addTransaction()
        },
      },
      {
        label: hideAmounts.value ? 'Pokaż kwoty' : 'Ukryj kwoty',
        icon: hideAmounts.value ? 'i-lucide-eye' : 'i-lucide-eye-off',
        onSelect: () => {
          uiStore.toggleHideAmounts()
          open.value = false
        },
      },
    ],
  },
  {
    id: 'pages',
    label: 'Strony',
    items: NAV_ITEMS.map(({ label, icon, to }) => ({
      label,
      icon,
      onSelect: go(to),
    })),
  },
])
</script>

<template>
  <UModal v-model:open="open" :ui="{ content: 'sm:max-w-xl rounded-2xl' }">
    <template #content>
      <UCommandPalette
        :groups="groups"
        placeholder="Szukaj stron i akcji..."
        class="h-80"
        :close="true"
        @update:open="open = $event"
      />
    </template>
  </UModal>
</template>
