<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { addTransaction } = useModals()

defineShortcuts({ n: () => addTransaction() })

const open = defineModel<boolean>('open', { default: true })

const route = useRoute()
const uiStore = useUiStore()
const { hideAmounts } = storeToRefs(uiStore)

const fromMenu = (action: () => void) => () => {
  if (!window.matchMedia('(min-width: 64rem)').matches) open.value = false
  action()
}
const openSearch = fromMenu(() => (uiStore.commandPaletteOpen = true))
const openAddTransaction = fromMenu(() => addTransaction())

const items = computed<NavigationMenuItem[]>(() =>
  NAV_ITEMS.map((item) => ({
    ...item,
    'aria-label': item.label,
    active:
      item.to === LINKS.DASHBOARD ? undefined : route.path.startsWith(item.to),
  }))
)
</script>

<template>
  <USidebar
    v-model:open="open"
    variant="sidebar"
    collapsible="icon"
    rail
    :menu="{ side: 'right', title: 'Menu' }"
  >
    <template #header="{ state, close }">
      <NuxtLink
        :to="LINKS.DASHBOARD"
        aria-label="MyMoney – przegląd"
        class="block w-fit"
      >
        <AppLogo :icon-only="state === 'collapsed'" :size="36" />
      </NuxtLink>
      <UiIconButton
        icon="i-lucide-x"
        label="Zamknij menu"
        color="neutral"
        variant="ghost"
        class="ms-auto lg:hidden"
        @click="close"
      />
    </template>

    <template #default="{ state }">
      <div class="flex flex-col gap-2.5">
        <UTooltip
          :disabled="state === 'expanded'"
          text="Dodaj transakcję"
          :kbds="['N']"
          :content="{ side: 'right' }"
        >
          <UButton
            icon="i-lucide-plus"
            :label="state === 'expanded' ? 'Dodaj transakcję' : undefined"
            :square="state === 'collapsed'"
            block
            size="lg"
            aria-label="Dodaj transakcję"
            aria-keyshortcuts="N"
            @click="openAddTransaction"
          >
            <template v-if="state === 'expanded'" #trailing>
              <UKbd
                value="N"
                size="sm"
                class="ms-auto bg-black/15 text-current ring-0 max-lg:hidden"
              />
            </template>
          </UButton>
        </UTooltip>

        <UTooltip
          :disabled="state === 'expanded'"
          text="Szukaj (Ctrl K)"
          :content="{ side: 'right' }"
        >
          <button
            type="button"
            aria-label="Szukaj"
            aria-keyshortcuts="Control+K"
            class="w-full h-9 max-lg:h-11 max-lg:text-base flex items-center gap-3 rounded-lg bg-primary/8 hover:bg-primary/15 px-2 text-sm text-muted hover:text-mm-violet-light transition-colors cursor-pointer overflow-hidden"
            @click="openSearch"
          >
            <UIcon name="i-lucide-search" class="size-5 shrink-0" />
            <template v-if="state === 'expanded'">
              <span class="flex-1 text-left">Szukaj...</span>
              <!-- shortcuts mean nothing on a phone -->
              <UKbd value="Ctrl" size="sm" class="max-lg:hidden" /><UKbd
                value="K"
                size="sm"
                class="-ml-1.5 max-lg:hidden"
              />
            </template>
          </button>
        </UTooltip>
      </div>

      <nav aria-label="Menu główne">
        <UNavigationMenu
          :items="items"
          orientation="vertical"
          color="neutral"
          :collapsed="state === 'collapsed'"
          tooltip
          :ui="
            state === 'collapsed'
              ? { link: 'size-9 justify-center p-0' }
              : undefined
          "
        />
      </nav>
    </template>

    <template #footer="{ state }">
      <GuestMode
        :icons-only="state === 'collapsed'"
        :class="{ 'flex-col': state === 'collapsed' }"
      />
      <div
        class="flex gap-2"
        :class="
          state === 'expanded' ? 'items-center' : 'flex-col items-stretch'
        "
      >
        <UTooltip
          :text="hideAmounts ? 'Pokaż kwoty' : 'Ukryj kwoty'"
          :disabled="state === 'expanded'"
          :content="{ side: 'right' }"
        >
          <UButton
            :icon="hideAmounts ? 'i-lucide-eye' : 'i-lucide-eye-off'"
            :label="
              state === 'expanded'
                ? hideAmounts
                  ? 'Pokaż kwoty'
                  : 'Ukryj kwoty'
                : undefined
            "
            :aria-label="hideAmounts ? 'Pokaż kwoty' : 'Ukryj kwoty'"
            color="neutral"
            variant="soft"
            block
            class="flex-1 font-medium"
            @click="uiStore.toggleHideAmounts()"
          />
        </UTooltip>
        <UTooltip text="Zmień motyw" :content="{ side: 'right' }">
          <UColorModeButton
            color="neutral"
            variant="soft"
            class="justify-center"
          />
        </UTooltip>
        <LogoutButton />
      </div>

      <div class="hidden lg:block -mx-4 px-4 pt-2.5 border-t border-default">
        <UTooltip
          text="Rozwiń menu"
          :disabled="state === 'expanded'"
          :content="{ side: 'right' }"
        >
          <UButton
            :icon="
              state === 'expanded'
                ? 'i-lucide-panel-left-close'
                : 'i-lucide-panel-left-open'
            "
            :label="state === 'expanded' ? 'Zwiń menu' : undefined"
            color="neutral"
            variant="ghost"
            block
            class="font-medium"
            :aria-label="state === 'expanded' ? 'Zwiń menu' : 'Rozwiń menu'"
            @click="open = !open"
          />
        </UTooltip>
      </div>
    </template>
  </USidebar>
</template>
