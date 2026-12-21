<script setup lang="ts">
import type { HistoryFilter } from '~/components/assets/HistoryTable.vue'
import type { AssetInPortfolio } from '~/components/assets/PortfolioList.vue'

const route = useRoute()
const id = route.params.id as string
const store = useAssetsStore()
const {
  openAsset,
  openAssetDelete,
  openAssetValue,
  openInvestmentBuy,
  confirmDelete,
} = useModals()

const { pending } = usePageData(
  'assets-page',
  () => store.fetchAssets(),
  'Nie udało się pobrać aktywa'
)
const asset = computed(() => store.assets.find((a) => a.id === id))
useHead({ title: () => asset.value?.name ?? 'Aktywo' })
const loading = computed(
  () => !store.loaded && (store.loading || pending.value)
)

const base = `/api/investments/assets/${id}`
const {
  data: purchasesData,
  loading: purchasesLoading,
  refresh: refreshPurchases,
} = usePageData(
  `asset-purchases-${id}`,
  (fetch) => fetch<APIResponse<AssetPurchase[]>>(`${base}/purchases`),
  'Nie udało się pobrać transakcji aktywa'
)
const {
  data: snapshotsData,
  loading: snapshotsLoading,
  refresh: refreshSnapshots,
} = usePageData(
  `asset-snapshots-${id}`,
  (fetch) => fetch<APIResponse<AssetSnapshot[]>>(`${base}/snapshots`),
  'Nie udało się pobrać wycen'
)
const { data: portfoliosData, refresh: refreshPortfolios } = usePortfolios()

const purchases = computed(() => purchasesData.value?.data ?? [])
const snapshots = computed(() => snapshotsData.value?.data ?? [])
const chartTxs = computed(() =>
  purchases.value.map((p) => ({
    date: p.date,
    type: p.type,
    amount: parseFloat(p.amount),
  }))
)
const yearlyPerf = computed(() => perfByYear(snapshots.value, chartTxs.value))
const historyLoading = computed(
  () => purchasesLoading.value || snapshotsLoading.value
)

const reload = () =>
  Promise.all([
    store.fetchAssets({ force: true }),
    refreshPurchases(),
    refreshSnapshots(),
    refreshPortfolios(),
  ])
const after = async (saved: unknown) => {
  if (saved) await reload()
}

const lastValuation = computed(() => snapshots.value.at(-1) ?? null)
const inPortfolios = computed(() =>
  (portfoliosData.value ?? []).flatMap((p) =>
    p.sections.flatMap((s) =>
      s.items
        .filter(
          (i) => i.holding.kind === HOLDING_KINDS.ASSET && i.holding.id === id
        )
        .map((i): AssetInPortfolio => ({
          id: `${p.id}-${i.id}`,
          to: `${LINKS.PORTFOLIOS}/${p.id}`,
          name: p.name,
          group: s.name,
          value: i.value,
          whole: i.allocatedAmount === null,
          share: percentOf(i.value, p.totalValue),
          target: s.targetPercent,
        }))
    )
  )
)

// as many as fit beside the summary; the rest in a window
const PORTFOLIOS_SHOWN = 2
const portfoliosOpen = ref(false)

const filter = ref<HistoryFilter>('all')
const FILTERS = [
  { label: 'Wszystko', value: 'all' },
  { label: 'Transakcje', value: 'transactions' },
  { label: 'Wyceny', value: 'valuations' },
]

const trade = async (row: AssetPurchase | null = null) =>
  after(await openInvestmentBuy({ preselectedAssetId: id, row }))
const valuate = async (row: AssetSnapshot | null = null) =>
  after(await openAssetValue({ assetId: id, row }))
const addMenu = [
  {
    label: 'Zakup / sprzedaż',
    icon: 'i-lucide-arrow-left-right',
    onSelect: () => trade(),
  },
  { label: 'Wycena', icon: 'i-lucide-gauge', onSelect: () => valuate() },
]

const deletePurchase = (row: AssetPurchase) =>
  confirmDelete({
    title: `Usunąć transakcję „${row.name}”?`,
    description: 'Zmieni się wkład i zwrot. Tej operacji nie można cofnąć.',
    success: 'Transakcja została usunięta',
    error: 'Nie udało się usunąć transakcji',
    url: `/api/transactions/${row.id}`,
    then: reload,
  })
const deleteSnapshot = (row: AssetSnapshot) =>
  confirmDelete({
    title: `Usunąć wycenę z ${formatDate(row.date)}?`,
    description: 'Tej operacji nie można cofnąć.',
    success: 'Wycena została usunięta',
    error: 'Nie udało się usunąć wyceny',
    url: `${base}/snapshots/${row.id}`,
    then: reload,
  })

const editAsset = async () =>
  asset.value && after(await openAsset({ row: asset.value }))
const deleteAsset = async () => {
  if (!asset.value || !(await openAssetDelete({ asset: asset.value }))) return
  await store.fetchAssets({ force: true })
  await navigateTo(LINKS.ASSETS)
}
</script>

<template>
  <div>
    <SubHeader wide-center>
      <template #center>
        <!-- narrow, edit / delete go in the "⋯" next to them -->
        <div v-if="asset" class="flex items-stretch gap-1">
          <UButton
            label="Kup / sprzedaj"
            icon="i-lucide-arrow-left-right"
            color="neutral"
            variant="ghost"
            :class="FRAMED_BUTTON"
            class="flex-1 justify-center font-semibold py-2 max-sm:py-3 @5xl/main:flex-none @5xl/main:min-w-44"
            @click="trade()"
          />
          <UButton
            label="Nowa wycena"
            icon="i-lucide-gauge"
            color="neutral"
            variant="ghost"
            :class="FRAMED_BUTTON"
            class="flex-1 justify-center font-semibold py-2 max-sm:py-3 @5xl/main:flex-none @5xl/main:min-w-44"
            @click="valuate()"
          />
          <div class="@5xl/main:hidden flex">
            <UiRowMenu
              :trigger-class="`h-auto w-11 sm:w-9 justify-center ${FRAMED_BUTTON}`"
              :actions="[
                {
                  label: 'Edytuj aktywo',
                  icon: 'i-lucide-pencil',
                  onSelect: editAsset,
                },
                {
                  label: 'Usuń aktywo',
                  icon: 'i-lucide-trash-2',
                  danger: true,
                  onSelect: deleteAsset,
                },
              ]"
            />
          </div>
        </div>
      </template>
      <div
        v-if="asset"
        data-wide-only
        class="hidden @5xl/main:flex justify-end gap-1"
      >
        <UiActionButton
          action="edit"
          label="Edytuj aktywo"
          @click="editAsset"
        />
        <UiActionButton
          action="delete"
          label="Usuń aktywo"
          @click="deleteAsset"
        />
      </div>
    </SubHeader>

    <UiEmptyState v-if="!loading && !asset" as="h1">
      Nie znaleziono aktywa
    </UiEmptyState>

    <div v-else class="space-y-6">
      <div class="grid grid-cols-1 @5xl/main:grid-cols-3 gap-6">
        <AssetsSummaryCard
          class="@5xl/main:col-span-2"
          :asset
          :loading
          :last-valuation="
            snapshotsData ? (lastValuation?.date ?? null) : undefined
          "
          @valuate="valuate()"
        />

        <UiPanel title="W portfelach">
          <template v-if="inPortfolios.length > PORTFOLIOS_SHOWN" #actions>
            <button
              type="button"
              class="text-[13px] font-medium text-mm-violet-light hover:text-highlighted transition-colors cursor-pointer"
              @click="portfoliosOpen = true"
            >
              Wszystkie ({{ inPortfolios.length }}) →
            </button>
          </template>
          <!-- room for two rows always: the box doesn't move with fewer -->
          <div class="flex-1 flex flex-col justify-center min-h-31">
            <AssetsPortfolioList
              v-if="!portfoliosData || inPortfolios.length"
              :loading="!portfoliosData"
              :items="inPortfolios.slice(0, PORTFOLIOS_SHOWN)"
            />
            <UiEmptyState v-else>Brak tego aktywa w portfelach</UiEmptyState>
          </div>
        </UiPanel>
      </div>

      <UModal v-model:open="portfoliosOpen" title="W portfelach">
        <template #body>
          <AssetsPortfolioList
            :items="inPortfolios"
            @open="portfoliosOpen = false"
          />
        </template>
      </UModal>

      <UiPanel title="Wartość w czasie">
        <PerformanceChart
          :snapshots="snapshots"
          :transactions="chartTxs"
          :loading="historyLoading"
        />
      </UiPanel>

      <div>
        <UiPanel title="Historia" add-label="Dodaj" :add-items="addMenu">
          <template #actions>
            <UTabs
              v-model="filter"
              :items="FILTERS"
              :content="false"
              size="xs"
              class="hidden @lg:flex"
              aria-label="Co pokazać"
            />
          </template>
          <UTabs
            v-model="filter"
            :items="FILTERS"
            :content="false"
            size="xs"
            class="@lg:hidden w-full mb-3"
            aria-label="Co pokazać"
          />
          <AssetsHistoryTable
            :purchases="purchases"
            :snapshots="snapshots"
            :filter="filter"
            :loading="historyLoading"
            @edit-purchase="trade"
            @edit-snapshot="valuate"
            @delete-purchase="deletePurchase"
            @delete-snapshot="deleteSnapshot"
          />
        </UiPanel>
      </div>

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
