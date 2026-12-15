<script setup lang="ts">
const { openAccount } = useModals()

const addAccount = async () => {
  if (await openAccount({ row: null })) refreshDashboard()
}
const { accounts = [], loading = false } = defineProps<{
  accounts?: AccountStats[]
  loading?: boolean
}>()

const daysLeft = (iso: string) =>
  Math.ceil((new Date(iso).getTime() - Date.now()) / 86_400_000)

const top = computed(() =>
  accounts
    .filter((a) => a.isActive)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5)
    .map((a) => ({
      ...a,
      daysLeft: a.durationEndDate ? daysLeft(a.durationEndDate) : null,
    }))
)

const subtitle = (a: AccountStats) => {
  const typeLabel =
    ACCOUNT_TYPES_LABELS[a.type as AppAccountType]?.replace(/^Konto /, '') ??
    a.type
  const first =
    a.percentage != null
      ? `${formatPercent(a.percentage)}%`
      : typeLabel.toLowerCase()
  return [a.bank, first].filter(Boolean).join(' · ')
}
</script>

<template>
  <DashboardPanel
    title="Salda kont"
    link-label="Wszystkie"
    :link-to="LINKS.ACCOUNTS"
    add-label="Dodaj konto"
    @add="addAccount"
  >
    <div v-if="loading" class="space-y-3">
      <USkeleton v-for="i in 5" :key="i" class="h-12 rounded-xl" />
    </div>
    <ul
      v-else-if="top.length"
      class="flex-1 flex flex-col divide-y divide-default"
    >
      <li
        v-for="a in top"
        :key="a.id"
        class="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0"
      >
        <div class="min-w-0 flex-1">
          <p class="text-sm font-medium text-highlighted truncate">
            {{ a.name }}
          </p>
          <p
            v-if="a.daysLeft !== null && a.daysLeft >= 0"
            class="text-caption text-warning truncate"
          >
            kończy się za {{ a.daysLeft }}
            {{ plural(a.daysLeft, ['dzień', 'dni', 'dni']) }}
          </p>
          <p v-else class="text-caption text-muted truncate">
            {{ subtitle(a) }}
          </p>
        </div>
        <p class="font-bold text-highlighted shrink-0">
          <UiAmount :value="a.balance" :options="{ includeZero: true }" />
        </p>
      </li>
      <li v-if="top.length < 5" class="flex-1 flex pt-3">
        <DashboardAddTile
          label="Dodaj konto"
          class="flex-1 min-h-14"
          @click="addAccount"
        />
      </li>
    </ul>
    <p v-else class="text-sm text-dimmed my-auto text-center">
      Brak aktywnych kont
    </p>
  </DashboardPanel>
</template>
