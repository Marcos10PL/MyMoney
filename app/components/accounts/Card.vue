<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

const { account, showBank = false } = defineProps<{
  account: Account
  transactionsLink: RouteLocationRaw
  // grouped by type: the institution instead
  showBank?: boolean
}>()
const emit = defineEmits<{ edit: []; reconcile: []; delete: [] }>()

const ending = computed(() => {
  if (!account.endDate) return null
  const days = daysUntil(account.endDate)
  if (days < 0)
    return { text: `zakończone ${formatDate(account.endDate)}`, class: '' }
  return {
    text: `kończy się za ${days} ${plural(days, ['dzień', 'dni', 'dni'])}`,
    class: 'text-mm-warning-text',
  }
})
</script>

<template>
  <!-- the name is the card's button, stretched over it; actions sit above -->
  <div
    role="group"
    :aria-label="account.name"
    class="group relative flex flex-col gap-3 rounded-xl border bg-muted cursor-pointer transition-colors hover:border-primary/50 has-[[data-open]:focus-visible]:ring-2 has-[[data-open]:focus-visible]:ring-primary"
    :class="
      account.isActive
        ? 'p-4 border-default'
        : 'p-3.75 opacity-80 border-2 border-dashed border-accented'
    "
  >
    <div class="flex items-start gap-3">
      <span
        class="size-9 rounded-lg flex items-center justify-center shrink-0"
        :class="ACCOUNT_TYPE_VISUALS[account.type].box"
      >
        <UIcon :name="ACCOUNT_TYPE_VISUALS[account.type].icon" class="size-4" />
      </span>
      <div class="min-w-0 flex-1">
        <button
          type="button"
          data-open
          class="block max-w-full text-start text-sm font-medium text-highlighted truncate outline-none cursor-pointer after:absolute after:inset-0 after:rounded-xl"
          @click="emit('edit')"
        >
          {{ account.name }}
        </button>
        <p class="text-caption text-muted truncate">
          {{
            showBank
              ? (account.bank?.name ?? 'Bez instytucji')
              : ACCOUNT_TYPES_LABELS[account.type]
          }}
          <template v-if="!account.isActive"> · nieaktywne</template>
          <template v-if="ending">
            · <span :class="ending.class">{{ ending.text }}</span>
          </template>
        </p>
      </div>
      <UiCardActions class="relative">
        <UiActionButton
          icon="i-lucide-list"
          label="Transakcje"
          :to="transactionsLink"
        />
        <UiActionButton
          icon="i-lucide-scale"
          label="Wyrównaj saldo"
          @click="emit('reconcile')"
        />
        <UiActionButton action="delete" @click="emit('delete')" />
      </UiCardActions>
    </div>

    <div class="flex items-baseline justify-between gap-8 mt-auto">
      <p class="min-w-0 text-caption text-dimmed truncate">
        {{ account.description }}
      </p>
      <p
        class="text-lg leading-none font-bold text-highlighted shrink-0 tabular-nums"
      >
        <UiAmount :value="account.balance" :options="{ includeZero: true }" />
      </p>
    </div>
  </div>
</template>
