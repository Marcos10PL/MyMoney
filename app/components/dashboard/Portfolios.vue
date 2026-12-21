<script setup lang="ts">
const { openPortfolio } = useModals()

const { data, loading, refresh } = usePortfolios()

const addPortfolio = async () => {
  if (await openPortfolio({ row: null })) await refresh()
}

const SLOTS = 2
const portfolios = computed(() =>
  [...(data.value ?? [])]
    .sort((a, b) => b.totalValue - a.totalValue)
    .slice(0, SLOTS)
)
</script>

<template>
  <UiPanel
    title="Portfele"
    link-label="Wszystkie"
    :link-to="LINKS.PORTFOLIOS"
    add-label="Dodaj portfel"
    @add="addPortfolio"
  >
    <div v-if="loading" class="space-y-2">
      <div
        v-for="i in SLOTS"
        :key="i"
        class="h-14 flex items-center justify-between gap-4 rounded-xl mm-inset px-3"
      >
        <div>
          <UiSkeletonText class="font-semibold leading-6" width="w-36" inset />
          <UiSkeletonText class="text-caption" width="w-20" inset />
        </div>
        <div>
          <UiSkeletonText
            class="font-bold leading-6 justify-end"
            width="w-24"
            inset
          />
          <UiSkeletonText class="text-caption justify-end" width="w-16" inset />
        </div>
      </div>
    </div>
    <div v-else class="space-y-2">
      <DashboardPortfolioRow
        v-for="p in portfolios"
        :key="p.id"
        :portfolio="p"
      />
      <UiAddTile
        v-if="portfolios.length < SLOTS"
        :label="portfolios.length ? 'Dodaj portfel' : 'Dodaj pierwszy portfel'"
        class="w-full"
        :class="portfolios.length ? 'min-h-14' : 'min-h-30'"
        @click="addPortfolio"
      />
    </div>
  </UiPanel>
</template>
