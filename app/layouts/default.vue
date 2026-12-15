<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'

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

const SEGMENT_LABELS: Record<string, string> = {
  investments: 'Inwestycje',
  ...Object.fromEntries(
    NAV_ITEMS.map((item) => [item.to.split('/').pop(), item.label])
  ),
}

const breadcrumbs = computed<BreadcrumbItem[]>(() => {
  const segments = route.path.split('/').filter(Boolean)
  if (segments.length === 0) return []

  const items: BreadcrumbItem[] = [
    { label: 'Przegląd', icon: 'i-lucide-house', to: LINKS.DASHBOARD },
  ]
  segments.forEach((seg, i) => {
    const to = '/' + segments.slice(0, i + 1).join('/')
    const isLast = i === segments.length - 1
    items.push({
      label: SEGMENT_LABELS[seg] ?? 'Szczegóły',
      // /investments has no page of its own
      to: isLast || seg === 'investments' ? undefined : to,
    })
  })
  return items
})
</script>

<template>
  <div class="flex flex-1 h-dvh overflow-hidden bg-default">
    <AppSidebar v-model:open="open" />

    <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
      <div
        class="lg:hidden h-14 shrink-0 flex items-center gap-3 px-4 border-b border-default"
      >
        <UButton
          icon="i-lucide-panel-left"
          color="neutral"
          variant="ghost"
          aria-label="Otwórz menu"
          @click="open = !open"
        />
        <AppLogo :size="26" />
      </div>

      <main class="flex-1 overflow-y-auto layout-main">
        <div class="@container/main px-4 py-5 md:px-8 md:py-7">
          <UBreadcrumb
            v-if="breadcrumbs.length"
            :items="breadcrumbs"
            class="mb-5"
          />
          <slot />
        </div>
      </main>
    </div>

    <AppCommandPalette />
  </div>
</template>
