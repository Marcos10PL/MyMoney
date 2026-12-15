<script setup lang="ts">
import { h } from 'vue'
import { UIcon, UTooltip } from '#components'

const props = defineProps<{
  portfolios: Portfolio[]
  assets: Asset[]
  loading: boolean
  onRefresh: () => Promise<void>
}>()

const {
  openPortfolio,
  openPortfolioAsset,
  openPortfolioPie,
  openDepositSimulator,
  confirm,
} = useModals()

const openCreatePortfolio = async () => {
  if (await openPortfolio({ row: null })) props.onRefresh()
}
const openEditPortfolio = async (p: Portfolio) => {
  if (await openPortfolio({ row: p })) props.onRefresh()
}
const openDeletePortfolio = (p: Portfolio) =>
  confirm({
    title: `Usuń portfel '${p.name}'`,
    description:
      'Wszystkie przypisania aktywów zostaną usunięte. Tej operacji nie można cofnąć.',
    successMessage: 'Portfel został usunięty',
    errorMessage: 'Nie udało się usunąć portfela',
    onConfirm: async () => {
      await $fetch(`/api/investments/portfolios/${p.id}`, {
        method: 'DELETE',
      })
      await props.onRefresh()
    },
  })

const openChart = (p: Portfolio) => openPortfolioPie({ portfolio: p })
const openSimulator = (p: Portfolio) => openDepositSimulator({ portfolio: p })

const openPA = async (
  portfolioId: string,
  entry: PortfolioAssetEntry | null
) => {
  const saved = await openPortfolioAsset({
    portfolioId,
    row: entry,
    assets: props.assets,
    portfolios: props.portfolios,
  })
  if (saved) props.onRefresh()
}
const openAddPA = (portfolioId: string) => openPA(portfolioId, null)
const openEditPA = (portfolioId: string, entry: PortfolioAssetEntry) =>
  openPA(portfolioId, entry)
const openDeletePA = (portfolioId: string, entry: PortfolioAssetEntry) =>
  confirm({
    title: `Usuń '${entry.asset.name}' z portfela?`,
    description:
      'Aktywo pozostanie na liście aktywów, zostanie tylko usunięte z tego portfela.',
    successMessage: 'Aktywo zostało usunięte z portfela',
    errorMessage: 'Nie udało się usunąć aktywa z portfela',
    onConfirm: async () => {
      await $fetch(
        `/api/investments/portfolios/${portfolioId}/assets/${entry.id}`,
        {
          method: 'DELETE',
        }
      )
      await props.onRefresh()
    },
  })

const columnVisibility = useLocalStorage(
  'table-columns-investments-portfolios',
  {}
)
const firstTable = ref<unknown>(null)
const setFirstTable = (el: unknown, isFirst: boolean) =>
  isFirst && (firstTable.value = el)

defineExpose({ openCreatePortfolio, firstTable, columnVisibility })

type PARow = PortfolioAssetEntry & { _color: string }

const portfolioEntriesWithColor = (portfolio: Portfolio): PARow[] =>
  portfolio.assets.map((entry) => ({
    ...entry,
    _color: ASSET_TYPE_META[entry.asset.type].color,
  }))

const makePortfolioAssetColumns = (portfolioId: string) => [
  ...createColumns<PARow>(
    [
      'asset',
      'effectiveValue',
      'costBasis',
      'gain',
      'gainPercent',
      'actualPercent',
      'targetPercent',
      'drift',
    ],
    {
      asset: {
        mapValue: (_, row) =>
          h('div', { class: 'flex items-center gap-2' }, [
            h('span', {
              class: 'w-2.5 h-2.5 rounded-sm shrink-0',
              style: { background: row._color },
            }),
            h('span', {}, row.asset.name),
            row.isDrifting
              ? h(
                  UTooltip,
                  {
                    text: 'Aktualny przydział aktywa różni się od docelowego',
                  },
                  () =>
                    h(UIcon, {
                      name: 'i-lucide-circle-alert',
                      class: 'text-warning text-sm',
                    })
                )
              : null,
            row.overAllocatedBy != null
              ? h(
                  UTooltip,
                  {
                    text: `Suma przydziałów tego aktywa przekracza jego wartość o ${formatCurrency(row.overAllocatedBy)}`,
                  },
                  () =>
                    h(UIcon, {
                      name: 'i-lucide-alert-triangle',
                      class: 'text-error text-sm',
                    })
                )
              : null,
          ]),
      },
      effectiveValue: { isCurrency: true },
      costBasis: { isCurrency: true },
      gain: {
        mapValue: (_, row) =>
          trendCell(row.gainPercent === null ? null : row.gain, () =>
            formatCurrency(row.gain, { includeZero: true, signed: true })
          ),
      },
      gainPercent: {
        mapValue: (_, row) =>
          trendCell(row.gainPercent, () =>
            formatSignedPercent(row.gainPercent)
          ),
      },
      actualPercent: {
        mapValue: (_, row) => `${formatPercent(row.actualPercent)}%`,
      },
      targetPercent: {
        mapValue: (_, row) =>
          row.targetPercent
            ? `${formatPercent(parseFloat(row.targetPercent))}%${row.maxDeviation ? ` ±${formatPercent(parseFloat(row.maxDeviation), 0)} pp` : ''}`
            : '—',
      },
      drift: {
        mapValue: (_, row) =>
          row.drift !== null
            ? h(
                'span',
                {
                  class: row.isDrifting
                    ? 'text-warning font-semibold'
                    : 'text-muted',
                },
                formatSignedPercent(row.drift, 1, ' pp')
              )
            : h('span', {}, '—'),
      },
    }
  ),
  createActionColumn<PARow>('Akcje', [
    { edit: true, onClick: (entry) => openEditPA(portfolioId, entry) },
    { delete: true, onClick: (entry) => openDeletePA(portfolioId, entry) },
  ]),
]
</script>

<template>
  <div class="mt-4">
    <div
      v-if="props.loading && props.portfolios.length === 0"
      class="flex justify-center py-8"
    >
      <UIcon
        name="i-lucide-loader-circle"
        class="animate-spin text-2xl text-muted"
      />
    </div>

    <div
      v-else-if="!props.loading && props.portfolios.length === 0"
      class="text-center text-muted py-8"
    >
      Brak portfeli.
    </div>

    <div v-else class="space-y-4">
      <UCard
        v-for="portfolio in props.portfolios"
        :key="portfolio.id"
        :ui="{
          header: 'min-w-full',
        }"
      >
        <template #header>
          <div
            class="flex flex-col-reverse md:flex-row md:justify-between gap-x-4"
          >
            <div class="flex items-center gap-2">
              <p class="font-semibold truncate">{{ portfolio.name }}</p>
              <UiNotesCell
                v-if="portfolio.description"
                :text="portfolio.description"
                tooltip="Pokaż opis"
              />
            </div>

            <div class="flex gap-1 shrink-0 -mt-2 ml-auto md:mt-0">
              <UTooltip text="Dodaj aktywo">
                <UButton
                  icon="i-lucide-plus"
                  color="primary"
                  variant="ghost"
                  size="sm"
                  @click="openAddPA(portfolio.id)"
                />
              </UTooltip>
              <UTooltip text="Szczegóły portfela">
                <UButton
                  icon="i-lucide-external-link"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  :to="`/investments/portfolios/${portfolio.id}`"
                />
              </UTooltip>
              <UTooltip text="Wykres struktury">
                <UButton
                  icon="i-lucide-pie-chart"
                  color="info"
                  variant="ghost"
                  size="sm"
                  @click="openChart(portfolio)"
                />
              </UTooltip>
              <UTooltip text="Symulator wpłaty">
                <UButton
                  icon="i-lucide-calculator"
                  color="neutral"
                  variant="ghost"
                  size="sm"
                  @click="openSimulator(portfolio)"
                />
              </UTooltip>
              <UTooltip text="Edytuj">
                <UButton
                  icon="lucide:pen"
                  color="info"
                  variant="ghost"
                  size="sm"
                  @click="openEditPortfolio(portfolio)"
                />
              </UTooltip>
              <UTooltip text="Usuń">
                <UButton
                  icon="lucide:trash-2"
                  color="error"
                  variant="ghost"
                  size="sm"
                  @click="openDeletePortfolio(portfolio)"
                />
              </UTooltip>
            </div>
          </div>

          <div class="flex items-center gap-2 flex-wrap">
            <UBadge
              variant="soft"
              color="neutral"
              class="text-sm font-mono -ml-0.5"
            >
              <UiAmount
                :value="portfolio.totalValue"
                :options="{ includeZero: true }"
              />
            </UBadge>
            <span
              v-if="!isZeroAt(portfolio.totalGain)"
              class="text-xs font-mono"
              :class="portfolio.totalGain > 0 ? 'text-success' : 'text-error'"
            >
              {{ formatCurrency(portfolio.totalGain, { signed: true }) }}
              <template v-if="portfolioGainPercent(portfolio) !== null">
                ({{ formatSignedPercent(portfolioGainPercent(portfolio)) }})
              </template>
            </span>
          </div>
        </template>

        <div
          v-if="portfolio.assets.length === 0"
          class="text-sm text-muted text-center py-4"
        >
          Brak aktywów w tym portfelu.
        </div>
        <UTable
          v-else
          :ref="(el) => setFirstTable(el, portfolios.indexOf(portfolio) === 0)"
          v-model:column-visibility="columnVisibility"
          :data="portfolioEntriesWithColor(portfolio)"
          :columns="makePortfolioAssetColumns(portfolio.id)"
        />
      </UCard>
    </div>
  </div>
</template>
