<script setup lang="ts">
const { portfolio } = defineProps<{ portfolio: PortfolioListItem }>()

const changePercent = computed(() => portfolioGainPercent(portfolio))
const sparkColor = computed(() =>
  isZeroAt(changePercent.value, 1)
    ? 'var(--ui-text-muted)'
    : changePercent.value! > 0
      ? 'var(--mm-gain)'
      : 'var(--mm-loss)'
)

const drifting = computed(
  () => portfolio.assets.filter((a) => a.isDrifting).length
)
</script>

<template>
  <NuxtLink
    :to="LINKS.PORTFOLIOS"
    class="h-14 flex items-center gap-4 rounded-xl mm-inset hover:bg-mm-inset-hover px-3 transition-colors"
  >
    <div class="min-w-0 flex-1">
      <p class="font-semibold text-highlighted leading-6 truncate">
        {{ portfolio.name }}
      </p>
      <p v-if="drifting" class="text-caption text-warning truncate">
        {{ drifting }}
        {{ plural(drifting, ['aktywo', 'aktywa', 'aktywów']) }} poza celem
      </p>
      <p v-else class="text-caption text-muted truncate">
        {{ portfolio.assets.length }}
        {{ plural(portfolio.assets.length, ['aktywo', 'aktywa', 'aktywów']) }}
      </p>
    </div>

    <DashboardSparkline
      v-if="portfolio.sparkline.length > 1"
      :values="portfolio.sparkline"
      :color="sparkColor"
      class="hidden @md:block w-28 h-7 shrink-0"
    />

    <div class="text-right shrink-0">
      <p class="font-bold text-highlighted leading-6">
        <UiAmount
          :value="portfolio.totalValue"
          :options="{ includeZero: true }"
        />
      </p>
      <p
        v-if="changePercent !== null"
        class="text-caption tabular-nums"
        :class="trendClass(changePercent, 1)"
      >
        {{ formatSignedPercent(changePercent, 1) }}
      </p>
    </div>
  </NuxtLink>
</template>
