<script setup lang="ts">
defineProps<{ iconsOnly?: boolean }>()

const { user } = useUserSession()
const { showError } = useToasts()
const loading = ref(false)

const restore = async () => {
  loading.value = true
  try {
    await $fetch('/api/guest/reset', { method: 'POST' })
    reloadNuxtApp()
  } catch (error) {
    showError(errorMessage(error, 'Nie udało się przywrócić danych'))
    loading.value = false
  }
}
</script>

<template>
  <div
    v-if="user?.role === USER_ROLES.GUEST"
    class="flex items-center gap-1 rounded-md bg-warning/10 p-1 text-sm"
    :class="{ 'ps-2.5': !iconsOnly }"
  >
    <span
      class="font-medium text-mm-warning-text"
      :class="iconsOnly ? 'sr-only' : 'me-auto'"
      >Tryb gościa</span
    >
    <UiInfoPopover
      tooltip="Czym jest tryb gościa?"
      description="Konto gościa jest prywatne. Zawiera dane przykładowe i służy wyłącznie do wypróbowania aplikacji. Nie należy zapisywać tu ważnych ani poufnych danych."
      size="xs"
      color="warning"
      variant="ghost"
    />
    <UiIconButton
      icon="i-lucide-rotate-ccw"
      label="Przywróć dane przykładowe"
      size="xs"
      color="warning"
      variant="ghost"
      :loading="loading"
      @click="restore"
    />
  </div>
</template>
