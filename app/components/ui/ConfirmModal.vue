<script setup lang="ts">
// Runs `onConfirm` and shows the toasts itself; closes with `true` on success
const {
  confirmLabel = 'Usuń',
  type = 'error',
  successMessage,
  errorMessage,
  onConfirm,
} = defineProps<{
  title: string
  description?: string
  confirmLabel?: string
  type?: 'error' | 'primary'
  successMessage?: string
  errorMessage?: string
  onConfirm: () => Promise<void>
}>()

const emit = defineEmits<{ close: [confirmed?: boolean] }>()
const { showSuccess, showError } = useToasts()

const loading = ref(false)

const handleConfirm = async () => {
  loading.value = true
  try {
    await onConfirm()
    if (successMessage) showSuccess(successMessage)
    emit('close', true)
  } catch {
    if (errorMessage) showError(errorMessage)
    loading.value = false
  }
}
</script>

<template>
  <UModal
    :title
    :description
    :dismissible="!loading"
    :close="loading ? false : { onClick: () => emit('close', false) }"
    :ui="{ footer: 'min-w-full' }"
    @update:open="(isOpen) => !isOpen && !loading && emit('close', false)"
  >
    <template #footer>
      <UiModalButtons
        :label="confirmLabel"
        :loading
        :type
        @confirm="handleConfirm"
        @cancel="emit('close', false)"
      />
    </template>
  </UModal>
</template>
