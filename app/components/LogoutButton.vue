<script setup lang="ts">
const { fetch: refreshSession, user } = useUserSession()

const loading = ref(false)

const handleLogout = async () => {
  loading.value = true

  try {
    await $fetch('/api/auth/logout', {
      method: 'POST',
    })
    await refreshSession()
  } finally {
    loading.value = false
    await leaveToLogin('logout')
  }
}
</script>

<template>
  <UiIconButton
    v-if="user"
    icon="lucide:log-out"
    label="Wyloguj się"
    variant="soft"
    color="neutral"
    class="justify-center"
    :loading="loading"
    @click="handleLogout"
  />
</template>
