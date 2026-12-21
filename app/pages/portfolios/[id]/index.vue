<script setup lang="ts">
const route = useRoute()
const id = route.params.id as string
const {
  openPortfolio,
  openPortfolioSection,
  openPortfolioItem,
  openDepositSimulator,
  confirmDelete,
} = useModals()

const { data, loading, refresh: refreshList } = usePortfolios()
const {
  data: performance,
  loading: historyLoading,
  refresh: refreshPerformance,
} = usePageData(
  `portfolio-performance-${id}`,
  (fetch) =>
    fetch<APIResponse<PortfolioPerformance>>(
      `/api/investments/portfolios/${id}/performance`
    ).then((r) => r.data),
  'Nie udało się pobrać historii portfela'
)
const refresh = () => Promise.all([refreshList(), refreshPerformance()])

const portfolios = computed(() => data.value ?? [])
const portfolio = computed(() => portfolios.value.find((p) => p.id === id))

const snapshots = computed(() => performance.value?.snapshots ?? [])
const txs = computed(() => performance.value?.transactions ?? [])
const yearlyPerf = computed(() => perfByYear(snapshots.value, txs.value))

const gainPercent = computed(() =>
  portfolio.value ? portfolioGainPercent(portfolio.value) : null
)

const figures = computed(() => {
  const p = portfolio.value
  const pct = gainPercent.value
  return [
    { label: 'Wkład', amount: p?.totalCostBasis ?? 0 },
    {
      label: 'Zwrot',
      amount: p?.totalGain ?? 0,
      signed: true,
      percent: pct,
      class: netClass(p?.totalGain ?? 0),
    },
  ]
})

const targetsSum = computed(() => {
  const set = portfolio.value?.sections.filter((s) => s.targetPercent !== null)
  if (!set?.length) return null
  const sum = sumBy(set, (s) => s.targetPercent!)
  return Math.abs(sum - 100) > 0.005 ? sum : null
})

const after = async (saved: unknown) => {
  if (saved) await refresh()
}
const base = `/api/investments/portfolios/${id}`

const editPortfolio = async () =>
  portfolio.value && after(await openPortfolio({ row: portfolio.value }))
const deletePortfolio = () =>
  confirmDelete({
    title: `Usuń portfel '${portfolio.value?.name}'.`,
    description:
      'Usunięte zostaną jego grupy. Konta i aktywa zostają. Tej operacji nie można cofnąć.',
    success: 'Portfel został usunięty',
    error: 'Nie udało się usunąć portfela',
    url: base,
    then: async () => {
      await refresh()
      await navigateTo(LINKS.PORTFOLIOS)
    },
  })

const addGroup = async () =>
  after(await openPortfolioSection({ portfolioId: id, row: null }))
const editGroup = async (s: PortfolioSection) =>
  after(await openPortfolioSection({ portfolioId: id, row: s }))
const deleteGroup = (s: PortfolioSection) =>
  confirmDelete({
    title: `Usuń grupę '${sectionName(s)}'.`,
    description:
      'Konta i aktywa z tej grupy zostają, znikną tylko z portfela. Tej operacji nie można cofnąć.',
    success: 'Grupa została usunięta',
    error: 'Nie udało się usunąć grupy',
    url: `${base}/sections/${s.id}`,
    then: refresh,
  })

const itemModal = (
  section: PortfolioSection | null,
  row: PortfolioItem | null
) =>
  openPortfolioItem({
    portfolioId: id,
    section,
    row,
    portfolios: portfolios.value,
  })
const addItem = async (group: PortfolioSection | null = null) =>
  after(await itemModal(group, null))
const editItem = async (s: PortfolioSection, i: PortfolioItem) =>
  after(await itemModal(s, i))
const addMenu = [
  {
    label: 'Konto lub aktywo',
    icon: 'i-lucide-wallet',
    onSelect: () => addItem(),
  },
  { label: 'Grupa', icon: 'i-lucide-layers', onSelect: addGroup },
]
const removeItem = (i: PortfolioItem) =>
  confirmDelete({
    title: `Usuń '${i.holding.name}' z portfela.`,
    description: `${i.holding.kind === HOLDING_KINDS.ASSET ? 'Aktywo' : 'Konto'} zostaje, zniknie tylko z portfela.`,
    success: 'Usunięto z portfela',
    error: 'Nie udało się usunąć z portfela',
    url: `${base}/items/${i.id}`,
    then: refresh,
  })
</script>

<template>
  <div>
    <SubHeader wide-center>
      <template #center>
        <div v-if="portfolio" class="flex items-stretch gap-1">
          <UButton
            label="Symulator wpłaty"
            icon="i-lucide-calculator"
            color="neutral"
            variant="ghost"
            :disabled="!portfolio.sections.length"
            :class="FRAMED_BUTTON"
            class="flex-1 justify-center font-semibold py-2 max-sm:py-3 @5xl/main:flex-none @5xl/main:min-w-48"
            @click="openDepositSimulator({ portfolio })"
          />
          <div class="@5xl/main:hidden flex">
            <UiRowMenu
              :trigger-class="`h-auto w-11 sm:w-9 justify-center ${FRAMED_BUTTON}`"
              :actions="[
                {
                  label: 'Edytuj portfel',
                  icon: 'i-lucide-pencil',
                  onSelect: editPortfolio,
                },
                {
                  label: 'Usuń portfel',
                  icon: 'i-lucide-trash-2',
                  danger: true,
                  onSelect: deletePortfolio,
                },
              ]"
            />
          </div>
        </div>
      </template>
      <div
        v-if="portfolio"
        data-wide-only
        class="hidden @5xl/main:flex justify-end gap-1"
      >
        <UiActionButton
          action="edit"
          label="Edytuj portfel"
          @click="editPortfolio"
        />
        <UiActionButton
          action="delete"
          label="Usuń portfel"
          @click="deletePortfolio"
        />
      </div>
    </SubHeader>

    <UiEmptyState v-if="!loading && !portfolio">
      Nie ma takiego portfela.
    </UiEmptyState>

    <div v-else class="space-y-6">
      <UCard :ui="{ body: 'p-5 sm:p-5 space-y-4' }">
        <div class="space-y-3">
          <h1 class="mm-label h-4 flex items-center gap-1 min-w-0">
            <UiSkeletonText v-if="loading" width="w-40" />
            <span v-else class="truncate">{{ portfolio?.name }}</span>
            <UiInfoPopover
              v-if="portfolio?.description"
              :description="portfolio.description"
              tooltip="Opis"
              variant="ghost"
              size="xs"
              align="start"
            />
          </h1>
          <div
            class="grid grid-cols-1 @md/main:grid-cols-2 @3xl/main:grid-cols-[minmax(0,1.4fr)_repeat(2,minmax(0,1fr))] gap-x-6 gap-y-4 items-baseline-last"
          >
            <div class="@md/main:col-span-2 @3xl/main:col-span-1 min-w-0">
              <UiSkeletonText
                v-if="loading"
                class="text-3xl font-bold"
                width="w-56"
              />
              <p
                v-else-if="portfolio"
                class="text-3xl font-bold text-highlighted tabular-nums"
              >
                <UiAmount
                  :value="portfolio.totalValue"
                  :options="{ includeZero: true }"
                />
              </p>
            </div>
            <div v-for="f in figures" :key="f.label" class="min-w-0">
              <p class="mm-label">{{ f.label }}</p>
              <UiSkeletonText
                v-if="loading"
                class="text-lg font-semibold"
                width="w-28"
              />
              <p
                v-else
                class="text-lg font-semibold tabular-nums whitespace-nowrap"
                :class="f.class || 'text-highlighted'"
              >
                <UiAmount
                  v-if="f.amount !== undefined"
                  :value="f.amount"
                  :options="{ includeZero: true, signed: f.signed }"
                />
                <template v-if="f.percent != null">
                  <span class="ms-1.5 text-sm font-medium">{{
                    formatSignedPercent(f.percent)
                  }}</span>
                </template>
              </p>
            </div>
          </div>
        </div>

        <PortfoliosStructureBar
          :loading="loading"
          :sections="portfolio?.sections"
        />
      </UCard>

      <UiPanel
        title="Skład portfela"
        add-label="Dodaj do portfela"
        :add-items="addMenu"
      >
        <UAlert
          v-if="targetsSum !== null"
          color="warning"
          variant="subtle"
          icon="i-lucide-triangle-alert"
          class="mb-3"
          title="Cele nie sumują się do 100%. Wyniki symulatora wpłaty będą niedokładne."
        />
        <PortfoliosSectionsTable
          v-if="loading || portfolio?.sections.length"
          :sections="portfolio?.sections ?? []"
          :loading="loading"
          @add="addItem"
          @edit="editGroup"
          @delete="deleteGroup"
          @edit-item="editItem"
          @remove-item="removeItem"
        />
        <UiAddTile
          v-else
          label="Dodaj pierwsze konto lub aktywo"
          hint="z docelowym udziałem; kilka rzeczy z jednym celem połączysz w grupę"
          class="w-full min-h-32"
          @click="addItem()"
        />
      </UiPanel>

      <UiPanel title="Wartość i zysk w czasie">
        <PerformanceChart
          :snapshots="snapshots"
          :transactions="txs"
          :loading="historyLoading"
        />
      </UiPanel>

      <UiPanel title="Wyniki roczne">
        <div class="-mx-5">
          <PerformanceYearlyTable
            :data="yearlyPerf"
            :loading="historyLoading"
          />
        </div>
      </UiPanel>
    </div>
  </div>
</template>
