<script setup lang="ts">
import type { ButtonProps } from '@nuxt/ui'
import type { RouteLocationRaw } from 'vue-router'

const ACTIONS = {
  edit: { icon: 'i-lucide-pencil', label: 'Edytuj', color: 'neutral' },
  delete: { icon: 'i-lucide-trash-2', label: 'Usuń', color: 'error' },
} as const

const {
  action,
  icon,
  label,
  color,
  to,
  loading = false,
  disabled = false,
  count,
  subject,
  expanded,
} = defineProps<{
  action?: keyof typeof ACTIONS
  icon?: string
  label?: string
  color?: ButtonProps['color']
  to?: RouteLocationRaw
  loading?: boolean
  disabled?: boolean
  count?: number
  subject?: string
  expanded?: boolean
}>()
const emit = defineEmits<{ click: [] }>()

const preset = computed(() => (action ? ACTIONS[action] : undefined))
const text = computed(() => label ?? preset.value?.label ?? '')
</script>

<template>
  <UTooltip :text="text">
    <UButton
      :icon="icon ?? preset?.icon"
      :color="color ?? preset?.color ?? 'neutral'"
      variant="ghost"
      size="md"
      :square="count === undefined"
      :label="count === undefined ? undefined : String(count)"
      class="tabular-nums p-2"
      :ui="{ leadingIcon: 'size-4' }"
      :to="to"
      :loading="loading"
      :disabled="disabled || loading"
      :aria-label="subject ? `${text}: ${subject}` : text"
      :aria-expanded="expanded"
      @click="emit('click')"
    />
  </UTooltip>
</template>
