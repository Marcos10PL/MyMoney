<script setup lang="ts">
import type { DropdownMenuItem } from '@nuxt/ui'

defineProps<{ label: string; items?: DropdownMenuItem[] }>()
const emit = defineEmits<{ click: [] }>()
</script>

<template>
  <UDropdownMenu
    v-if="items"
    :items="items"
    :content="{
      align: 'start',
      onCloseAutoFocus: (e: Event) => e.preventDefault(),
    }"
  >
    <UTooltip :text="label">
      <UButton
        icon="i-lucide-plus"
        size="xs"
        variant="soft"
        square
        :aria-label="label"
      />
    </UTooltip>
  </UDropdownMenu>
  <UiIconButton
    v-else
    icon="i-lucide-plus"
    :label="label"
    size="xs"
    variant="soft"
    square
    @click="emit('click')"
  />
</template>
