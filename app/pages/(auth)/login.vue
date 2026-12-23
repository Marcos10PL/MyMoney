<script setup lang="ts">
import type { FormSubmitEvent } from '@nuxt/ui'
import { loginSchema, type LoginBody } from '#shared/schemas'

useHead({ title: 'Logowanie' })

definePageMeta({ layout: 'auth' })

const { fetch: refreshSession } = useUserSession()
const { showError, showSuccess } = useToasts()

const state = reactive<LoginBody>({
  login: '',
  password: '',
})

const loading = ref(false)

const route = useRoute()
onMounted(() => {
  const left = Object.entries(LEFT_MESSAGES).find(
    ([reason]) => reason === route.query.left
  )?.[1]
  if (!left) return
  if (left.error) showError(left.text)
  else showSuccess(left.text)
  navigateTo(LINKS.LOGIN, { replace: true })
})

async function onSubmit(event: FormSubmitEvent<LoginBody>) {
  loading.value = true

  try {
    await $fetch('/api/auth/login', {
      method: 'POST',
      body: {
        login: event.data.login,
        password: event.data.password,
      },
    })

    await refreshSession()
    await navigateTo('/')
  } catch (error) {
    showError(errorMessage(error, 'Wystąpił błąd podczas logowania'))
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div>
    <h1 class="sr-only">Logowanie</h1>
    <UForm
      :schema="loginSchema"
      :state="state"
      class="space-y-4 w-full *:min-w-full"
      :disabled="loading"
      @submit="onSubmit"
    >
      <UiInput
        v-model="state.login"
        :max-length="VALIDATION.LOGIN_MAX_LENGTH"
        name="login"
        placeholder="Login"
        autocomplete="username"
      />

      <UiInput
        v-model="state.password"
        :max-length="VALIDATION.PASSWORD_MAX_LENGTH"
        name="password"
        type="password"
        placeholder="Hasło"
        autocomplete="current-password"
      />

      <UButton type="submit" :loading="loading" block> Zaloguj się </UButton>
    </UForm>
    <USeparator label="lub" class="my-4" />
    <GuestButton />
    <p class="mt-4 text-sm text-center">
      <NuxtLink
        :to="LINKS.REGISTER"
        class="font-medium text-mm-violet-light hover:text-highlighted"
      >
        Zarejestruj się
      </NuxtLink>
    </p>
  </div>
</template>
