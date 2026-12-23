<script setup lang="ts">
const preferences = usePreferencesStore()
await useAsyncData('preferences', () => preferences.load().then(() => true))

const colorMode = useColorMode()
onMounted(() => {
  const stored = preferences.preferences.theme
  if (stored && colorMode.preference !== stored) colorMode.preference = stored
  watch(
    () => colorMode.preference,
    (theme) => {
      if (theme === 'light' || theme === 'dark' || theme === 'system')
        preferences.set('theme', theme)
    }
  )
})

const savedOpen = useCookie<boolean>('sidebar-open', {
  default: () => true,
  maxAge: 60 * 60 * 24 * 365,
})
const open = ref(savedOpen.value)
const isDesktop = () => window.matchMedia('(min-width: 64rem)').matches

watch(open, (value) => {
  if (isDesktop()) savedOpen.value = value
})
const route = useRoute()
const { addTransaction } = useModals()

useHead({
  htmlAttrs: { class: 'h-full overflow-hidden' },
  bodyAttrs: { class: 'h-full overflow-hidden' },
})

watch(
  () => route.path,
  () => {
    if (import.meta.client && !isDesktop()) open.value = false
  }
)
</script>

<template>
  <div class="flex flex-1 h-dvh overflow-hidden bg-default">
    <a
      href="#main"
      class="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-elevated focus:px-3 focus:py-2 focus:text-sm focus:ring-2 focus:ring-primary"
      >Przejdź do treści</a
    >
    <AppSidebar v-model:open="open" />

    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <header
        class="relative lg:hidden h-14 shrink-0 flex items-center gap-3 px-4 border-b border-default"
      >
        <NuxtLink :to="LINKS.DASHBOARD" aria-label="MyMoney – przegląd">
          <AppLogo :size="26" />
        </NuxtLink>
        <GuestMode icons-only class="absolute left-1/2 -translate-x-1/2" />
        <div class="ms-auto flex items-center gap-1">
          <UiIconButton
            icon="i-lucide-plus"
            label="Dodaj transakcję"
            class="max-sm:p-2"
            @click="addTransaction()"
          />
          <UiIconButton
            icon="i-lucide-menu"
            label="Otwórz menu"
            class="max-sm:p-2"
            color="neutral"
            variant="ghost"
            :aria-expanded="open"
            @click="open = !open"
          />
        </div>
      </header>

      <main
        id="main"
        tabindex="-1"
        class="flex-1 overflow-y-auto layout-main outline-none"
      >
        <div class="@container/main px-4 py-5 md:px-8 md:py-7">
          <slot />
        </div>
      </main>
    </div>

    <AppCommandPalette />
  </div>
</template>
