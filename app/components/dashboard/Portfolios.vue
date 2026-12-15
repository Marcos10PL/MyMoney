<script setup lang="ts">
const { openPortfolio } = useModals()

const addPortfolio = async () => {
  if (await openPortfolio({ row: null }))
    await refreshNuxtData('dashboard-portfolios')
}

const { data, pending } = useLazyFetch('/api/investments/portfolios', {
  key: 'dashboard-portfolios',
  transform: (res) => res.data,
})

const SLOTS = 2
const portfolios = computed(() =>
  [...((data.value ?? []) as unknown as PortfolioListItem[])]
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, SLOTS)
)
</script>

<template>
  <DashboardPanel
    title="Portfele"
    link-label="Wszystkie"
    :link-to="LINKS.PORTFOLIOS"
    add-label="Dodaj portfel"
    @add="addPortfolio"
  >
    <div v-if="pending && !data" class="space-y-2">
      <USkeleton v-for="i in SLOTS" :key="i" class="h-14 rounded-xl" />
    </div>
    <div v-else class="space-y-2">
      <DashboardPortfolioRow
        v-for="p in portfolios"
        :key="p.id"
        :portfolio="p"
      />
      <DashboardAddTile
        v-if="portfolios.length < SLOTS"
        :label="portfolios.length ? 'Dodaj portfel' : 'Dodaj pierwszy portfel'"
        class="w-full"
        :class="portfolios.length ? 'h-14' : 'h-30'"
        @click="addPortfolio"
      />
    </div>
  </DashboardPanel>
</template>
