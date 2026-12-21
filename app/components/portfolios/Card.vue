<script setup lang="ts">
const { portfolio } = defineProps<{ portfolio: PortfolioListItem }>()
const emit = defineEmits<{
  simulate: []
  edit: []
  delete: []
}>()

const counts = computed(() => portfolioCounts(portfolio))
const gainPercent = computed(() => portfolioGainPercent(portfolio))
const sparkColor = computed(() =>
  isZeroAt(gainPercent.value, 1)
    ? 'var(--ui-text-muted)'
    : gainPercent.value! > 0
      ? 'var(--mm-gain)'
      : 'var(--mm-loss)'
)
</script>

<template>
  <div
    role="group"
    :aria-label="portfolio.name"
    class="relative flex flex-col gap-4 min-h-72 rounded-xl border border-default bg-muted p-5 transition-colors hover:border-primary/50 has-[[data-open]:focus-visible]:ring-2 has-[[data-open]:focus-visible]:ring-primary"
  >
    <div class="flex items-start gap-3">
      <div class="min-w-0 flex-1">
        <NuxtLink
          :to="`${LINKS.PORTFOLIOS}/${portfolio.id}`"
          data-open
          class="block font-semibold text-highlighted truncate outline-none after:absolute after:inset-0 after:rounded-xl"
        >
          {{ portfolio.name }}
        </NuxtLink>
        <p class="text-caption text-muted truncate">
          {{ counts.count
          }}<span v-if="counts.drift" class="text-mm-warning-text">{{
            counts.drift
          }}</span>
        </p>
      </div>
      <UiCardActions class="relative">
        <UiActionButton
          icon="i-lucide-calculator"
          label="Symulator wpłaty"
          :disabled="!portfolio.sections.length"
          @click="emit('simulate')"
        />
        <UiActionButton action="edit" @click="emit('edit')" />
        <UiActionButton action="delete" @click="emit('delete')" />
      </UiCardActions>
    </div>

    <div>
      <p class="text-2xl font-bold text-highlighted tabular-nums">
        <UiAmount
          :value="portfolio.totalValue"
          :options="{ includeZero: true }"
        />
      </p>
      <p
        class="text-base font-medium tabular-nums"
        :class="netClass(portfolio.totalGain)"
      >
        <UiAmount
          :value="portfolio.totalGain"
          :options="{ includeZero: true, signed: true }"
        />
        <span class="ms-1.5 text-xs">{{
          formatSignedPercent(gainPercent ?? 0)
        }}</span>
      </p>
    </div>

    <UiSparkline
      v-if="portfolio.sparkline.length > 1"
      :values="portfolio.sparkline"
      :color="sparkColor"
      class="w-full flex-1 min-h-12"
    />

    <div
      v-else-if="!portfolio.sections.length"
      class="flex-1 flex flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-default p-4 text-center"
    >
      <UIcon name="i-lucide-folder-plus" class="size-6 text-dimmed" />
      <p class="text-sm font-medium text-highlighted">Brak pozycji</p>
      <p class="text-caption text-muted">Kliknij, aby zarządzać portfelem</p>
    </div>
    <div v-else class="flex-1" />

    <PortfoliosStructureBar :sections="portfolio.sections" />
  </div>
</template>
