<script setup lang="ts">
import type { ButtonProps } from '#ui/types'

const { align = 'center', type = 'info' } = defineProps<{
  description?: string
  type?: 'info' | 'warning'
  align?: 'start' | 'center' | 'end'
  variant?: ButtonProps['variant']
  size?: ButtonProps['size']
  color?: ButtonProps['color']
  tooltip?: string
}>()
</script>

<template>
  <UPopover
    :content="{
      align,
      // no focus back on the button: it would bring the tooltip up again
      onCloseAutoFocus: (e: Event) => e.preventDefault(),
    }"
  >
    <UTooltip :text="tooltip" :disabled="!tooltip">
      <UButton
        :size="size"
        :color="color ? color : type === 'warning' ? 'warning' : 'neutral'"
        :variant="variant || 'outline'"
        class="cursor-pointer"
        :icon="type === 'warning' ? 'i-lucide-triangle-alert' : 'i-lucide-info'"
        @click.stop
      />
    </UTooltip>

    <template #content>
      <slot>
        <div class="text-sm p-2 text-wrap max-w-64">
          {{ description }}
        </div>
      </slot>
    </template>
  </UPopover>
</template>
