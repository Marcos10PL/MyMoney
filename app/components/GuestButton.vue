<script setup lang="ts">
const { fetch: refreshSession } = useUserSession()
const { showError } = useToasts()
const loading = ref(false)

const enter = async () => {
  loading.value = true
  try {
    await $fetch('/api/auth/guest', { method: 'POST' })
    await refreshSession()
    await navigateTo(LINKS.DASHBOARD)
  } catch (error) {
    showError(
      errorMessage(error, 'Coś poszło nie tak, należy spróbować później')
    )
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <UButton
    color="neutral"
    variant="outline"
    icon="i-lucide-user-round"
    block
    :loading="loading"
    @click="enter"
  >
    Wejdź jako gość
  </UButton>
</template>
