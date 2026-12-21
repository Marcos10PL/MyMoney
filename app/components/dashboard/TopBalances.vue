<script setup lang="ts">
const { openAccount } = useModals()

const addAccount = async () => {
  if (await openAccount({ row: null })) refreshDashboard()
}
const { accounts = [], loading = false } = defineProps<{
  accounts?: AccountStats[]
  loading?: boolean
}>()

const top = computed(() =>
  accounts
    .filter((a) => a.isActive)
    .sort((a, b) => b.balance - a.balance)
    .slice(0, 5)
    .map((a) => ({
      ...a,
      daysLeft: a.endDate ? daysUntil(a.endDate) : null,
    }))
)

const subtitle = (a: AccountStats) =>
  a.bank ?? ACCOUNT_TYPES_LABELS[a.type].toLowerCase()
</script>

<template>
  <UiPanel
    title="Salda kont"
    link-label="Wszystkie"
    :link-to="LINKS.ACCOUNTS"
    add-label="Dodaj konto"
    @add="addAccount"
  >
    <ul v-if="loading" class="flex flex-col divide-y divide-default">
      <UiListRow v-for="i in 5" :key="i" loading icon="" subtitle="">
        <template #trailing />
      </UiListRow>
    </ul>
    <ul
      v-else-if="top.length"
      class="flex-1 flex flex-col divide-y divide-default"
    >
      <UiListRow
        v-for="a in top"
        :key="a.id"
        :title="a.name"
        :icon="ACCOUNT_TYPE_VISUALS[a.type].icon"
        :icon-class="ACCOUNT_TYPE_VISUALS[a.type].box"
      >
        <template #subtitle>
          <p
            v-if="a.daysLeft !== null && a.daysLeft >= 0"
            class="text-caption text-mm-warning-text truncate"
          >
            kończy się za {{ a.daysLeft }}
            {{ plural(a.daysLeft, ['dzień', 'dni', 'dni']) }}
          </p>
          <p v-else class="text-caption text-muted truncate">
            {{ subtitle(a) }}
          </p>
        </template>
        <template #trailing>
          <p class="font-bold text-highlighted">
            <UiAmount :value="a.balance" :options="{ includeZero: true }" />
          </p>
        </template>
      </UiListRow>
      <li v-if="top.length < 5" class="flex-1 flex pt-3">
        <UiAddTile
          label="Dodaj konto"
          class="flex-1 min-h-14"
          @click="addAccount"
        />
      </li>
    </ul>
    <UiAddTile
      v-else
      :label="accounts.length ? 'Dodaj konto' : 'Dodaj pierwsze konto'"
      class="flex-1 min-h-28"
      @click="addAccount"
    />
  </UiPanel>
</template>
