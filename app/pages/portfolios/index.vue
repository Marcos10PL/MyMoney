<script setup lang="ts">
const { openPortfolio, openDepositSimulator, confirmDelete } = useModals()

const { data, loading: showSkeleton, refresh } = usePortfolios()

const portfolios = computed(() => data.value ?? [])

const totals = computed(() => {
  const sum = (pick: (p: PortfolioListItem) => number) =>
    sumBy(portfolios.value, pick)
  const value = sum((p) => p.totalValue)
  const cost = sum((p) => p.totalCostBasis)
  const gain = sum((p) => p.totalGain)
  return {
    value,
    cost,
    gain,
    gainPercent: percentOf(gain, cost),
  }
})

const addPortfolio = async () => {
  if (await openPortfolio({ row: null })) await refresh()
}

const editPortfolio = async (p: PortfolioListItem) => {
  if (await openPortfolio({ row: p })) await refresh()
}
const deletePortfolio = (p: PortfolioListItem) =>
  confirmDelete({
    title: `Usuń portfel '${p.name}'.`,
    description:
      'Usunięte zostaną jego grupy. Konta i aktywa zostają. Tej operacji nie można cofnąć.',
    success: 'Portfel został usunięty',
    error: 'Nie udało się usunąć portfela',
    url: `/api/investments/portfolios/${p.id}`,
    then: refresh,
  })
</script>

<template>
  <div>
    <SubHeader
      title="Portfele"
      create-button
      create-label="Dodaj portfel"
      @create="addPortfolio"
    />

    <UCard
      v-if="showSkeleton || portfolios.length"
      :ui="{
        body: 'p-5 sm:p-5 flex flex-col gap-3 @xl/main:flex-row @xl/main:items-center @xl/main:justify-between',
      }"
    >
      <div>
        <p class="mm-label">Łącznie w portfelach</p>
        <UiSkeletonText
          v-if="showSkeleton"
          class="text-2xl font-bold mt-1"
          width="w-48"
        />
        <p v-else class="text-2xl font-bold text-highlighted mt-1">
          <UiAmount :value="totals.value" :options="{ includeZero: true }" />
        </p>
      </div>
      <div
        v-if="showSkeleton"
        class="flex flex-wrap gap-x-12 gap-y-3 @xl/main:justify-end"
      >
        <div v-for="i in 2" :key="i">
          <UiSkeletonText class="mm-label @xl/main:justify-end" width="w-16" />
          <UiSkeletonText
            class="text-lg font-semibold mt-1 @xl/main:justify-end"
            width="w-28"
          />
        </div>
      </div>
      <div
        v-else-if="totals.cost > 0"
        class="flex flex-wrap gap-x-12 gap-y-3 @xl/main:text-right"
      >
        <div>
          <p class="mm-label">Wkład</p>
          <p class="text-lg font-semibold mt-1 tabular-nums text-highlighted">
            <UiAmount :value="totals.cost" :options="{ includeZero: true }" />
          </p>
        </div>
        <div>
          <p class="mm-label">Zwrot</p>
          <p
            class="text-lg font-semibold mt-1 tabular-nums"
            :class="netClass(totals.gain)"
          >
            <UiAmount
              :value="totals.gain"
              :options="{ includeZero: true, signed: true }"
            />
            <template v-if="totals.gainPercent !== null">
              <span class="ms-1.5 text-sm font-medium">{{
                formatSignedPercent(totals.gainPercent)
              }}</span>
            </template>
          </p>
        </div>
      </div>
    </UCard>

    <USeparator v-if="showSkeleton || portfolios.length" class="my-6" />

    <div
      v-if="showSkeleton"
      class="grid grid-cols-1 @3xl/main:grid-cols-2 @7xl/main:grid-cols-3 auto-rows-fr gap-4"
    >
      <PortfoliosCardSkeleton v-for="i in 3" :key="i" />
    </div>

    <UiAddTile
      v-else-if="!portfolios.length"
      label="Dodaj pierwszy portfel"
      hint="Konta i aktywa z docelowym udziałem, kilka z jednym celem w grupie"
      class="w-full min-h-40"
      @click="addPortfolio"
    />

    <div
      v-else
      class="grid grid-cols-1 @3xl/main:grid-cols-2 @7xl/main:grid-cols-3 auto-rows-fr gap-4"
    >
      <PortfoliosCard
        v-for="p in portfolios"
        :key="p.id"
        :portfolio="p"
        @simulate="openDepositSimulator({ portfolio: p })"
        @edit="editPortfolio(p)"
        @delete="deletePortfolio(p)"
      />
    </div>
  </div>
</template>
