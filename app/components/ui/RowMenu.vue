<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

export type RowMenuAction = {
  label: string
  icon: string
  danger?: boolean
  onSelect: () => void
}
const {
  actions,
  label = 'Więcej akcji',
  triggerClass,
} = defineProps<{
  actions: RowMenuAction[]
  label?: string
  triggerClass?: string
}>()

const items = computed<DropdownMenuItem[][]>(() => {
  const plain = actions.filter((a) => !a.danger)
  const danger = actions.filter((a) => a.danger)
  return [plain, danger]
    .filter((g) => g.length)
    .map((g) =>
      g.map((a) => ({
        label: a.label,
        icon: a.icon,
        color: a.danger ? ('error' as const) : undefined,
        onSelect: a.onSelect,
      }))
    )
})
</script>

<template>
  <UDropdownMenu
    :items="items"
    :content="{
      align: 'end',
      onCloseAutoFocus: (e: Event) => e.preventDefault(),
    }"
  >
    <UTooltip :text="label">
      <UButton
        icon="i-lucide-ellipsis-vertical"
        color="neutral"
        variant="ghost"
        size="sm"
        square
        :class="triggerClass"
        :aria-label="label"
        @click.stop
      />
    </UTooltip>
  </UDropdownMenu>
</template>
