<script setup lang="ts">
const { cancelLabel = 'Anuluj' } = defineProps<{
  label: string
  loading?: boolean
  type: 'error' | 'primary'
  form?: string
  cancelLabel?: string
  cancelDisabled?: boolean
  disabled?: boolean
}>()

const emit = defineEmits<{
  (e: 'confirm' | 'cancel'): void
}>()
</script>

<template>
  <div class="w-full flex justify-end gap-2 ml-auto sm:*:w-fit sm:*:px-4">
    <slot>
      <UButton
        variant="subtle"
        color="neutral"
        type="button"
        size="lg"
        :disabled="loading || cancelDisabled"
        block
        @click="emit('cancel')"
      >
        {{ cancelLabel }}
      </UButton>
      <UButton
        :color="type === 'error' ? 'error' : 'primary'"
        size="lg"
        block
        :loading="loading"
        :disabled="disabled"
        type="submit"
        :form="form"
        @click="emit('confirm')"
        @keydown.enter="emit('confirm')"
      >
        <slot name="label">{{ label }}</slot>
      </UButton>
    </slot>
  </div>
</template>
