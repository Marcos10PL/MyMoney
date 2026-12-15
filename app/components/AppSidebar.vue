<script setup lang="ts">
import type { NavigationMenuItem } from '@nuxt/ui'

const { addTransaction } = useModals()

defineShortcuts({ n: () => addTransaction() })

const open = defineModel<boolean>('open', { default: true })

const route = useRoute()
const uiStore = useUiStore()
const { hideAmounts } = storeToRefs(uiStore)

const groups = computed<{ label?: string; items: NavigationMenuItem[] }[]>(() =>
  NAV_GROUPS.map((g) => ({
    label: g.label,
    items: g.items.map((item) => ({
      ...item,
      active:
        item.to === LINKS.DASHBOARD
          ? undefined
          : route.path.startsWith(item.to),
    })),
  }))
)
</script>

<template>
  <USidebar v-model:open="open" variant="sidebar" collapsible="icon" rail>
    <template #header="{ state }">
      <NuxtLink
        :to="LINKS.DASHBOARD"
        aria-label="MyMoney – przegląd"
        class="block w-fit"
      >
        <AppLogo :icon-only="state === 'collapsed'" :size="36" />
      </NuxtLink>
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
            aria-label="Dodaj transakcję (N)"
            @click="addTransaction()"
          >
            <template v-if="state === 'expanded'" #trailing>
              <UKbd
                value="N"
                size="sm"
                class="ms-auto bg-black/15 text-current ring-0"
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
            class="w-full h-9 flex items-center gap-3 rounded-lg bg-primary/8 hover:bg-primary/15 px-2 text-sm text-muted hover:text-mm-violet-light transition-colors cursor-pointer overflow-hidden"
            @click="uiStore.commandPaletteOpen = true"
          >
            <UIcon name="i-lucide-search" class="size-5 shrink-0" />
            <template v-if="state === 'expanded'">
              <span class="flex-1 text-left">Szukaj...</span>
              <UKbd value="Ctrl" size="sm" /><UKbd
                value="K"
                size="sm"
                class="-ml-1.5"
              />
            </template>
          </button>
        </UTooltip>
      </div>

      <nav class="flex flex-col gap-4" aria-label="Menu główne">
        <div v-for="(group, i) in groups" :key="i" class="relative">
          <!-- centred: (1rem gap + 1.375rem header) / 2 - 1rem -->
          <span
            v-if="group.label && state === 'collapsed'"
            aria-hidden="true"
            class="absolute left-1/2 top-0.75 w-5 h-px -translate-x-1/2 -translate-y-1/2 bg-(--ui-text-dimmed)/60"
          />
          <!-- invisible, not removed: keeps its height -->
          <p
            v-if="group.label"
            class="mm-label px-2 pb-1.5 whitespace-nowrap overflow-hidden"
            :class="state === 'collapsed' && 'invisible'"
          >
            {{ group.label }}
          </p>
          <UNavigationMenu
            :items="group.items"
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
        </div>
      </nav>
    </template>

    <template #footer="{ state }">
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
