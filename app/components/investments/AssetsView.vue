<script setup lang="ts">
import {
  UBadge,
  UButton,
  UIcon,
  UiAmount,
  UiNotesCell,
  UTooltip,
} from '#components'
import { h } from 'vue'

const props = defineProps<{
  assets: Asset[]
  loading: boolean
  unallocatedMap: Map<string, number>
}>()

const emit = defineEmits<{ change: [] }>()

const { openAsset, openInvestmentBuy, confirm } = useModals()

const openCreateAsset = async () => {
  if (await openAsset({ row: null })) emit('change')
}

const openEditAsset = async (a: Asset) => {
  if (await openAsset({ row: a })) emit('change')
}

const openBuyModal = async (a: Asset) => {
  if (await openInvestmentBuy({ preselectedAssetId: a.id })) emit('change')
}

const openDeleteAsset = (a: Asset) =>
  confirm({
    title: `Usuń aktywo '${a.name}'`,
    description: 'Tej operacji nie można cofnąć.',
    successMessage: 'Aktywo zostało usunięte',
    errorMessage: 'Nie udało się usunąć aktywa',
    onConfirm: async () => {
      await $fetch(`/api/investments/assets/${a.id}`, { method: 'DELETE' })
      emit('change')
    },
  })

const router = useRouter()

const navLinkBtn = (to: string, icon: string, tooltip: string) =>
  h(
    UTooltip,
    { text: tooltip },
    {
      default: () =>
        h(UButton, {
          icon,
          size: 'xs',
          variant: 'soft',
          color: 'neutral',
          class: 'shrink-0',
          onClick: () => {
            router.push(to)
          },
        }),
    }
  )

const profitCell = (
  value: number,
  percent: number | null,
  display: () => string
) => trendCell(percent === null ? null : value, display)

const assetColumns = [
  ...createColumns<Asset>(
    [
      'name',
      'type',
      'accounts',
      'currentValue',
      'costBasis',
      'profit',
      'profitPercent',
    ],
    {
      type: {
        mapValue: (_, row) =>
          h(
            UBadge,
            {
              variant: 'subtle',
              color: 'neutral',
              class: 'border',
              style: {
                borderColor: ASSET_TYPE_META[row.type].color,
                opacity: 0.9,
              },
            },
            ASSET_TYPE_META[row.type].label
          ),
      },
      accounts: {
        mapValue: (_, row) =>
          row.accounts.length === 0
            ? '—'
            : h(UiNotesCell, {
                text: row.accounts
                  .map((a) =>
                    a.bankName ? `${a.name} (${a.bankName})` : a.name
                  )
                  .join(', '),
              }),
      },
      currentValue: {
        mapValue: (_, row) => {
          const free = props.unallocatedMap.get(row.id)
          const warnEl = free
            ? h(
                UTooltip,
                { text: `${formatCurrency(free)} nieprzydzielone` },
                {
                  default: () =>
                    h(UIcon, {
                      name: 'i-lucide-triangle-alert',
                      class: 'text-warning shrink-0',
                    }),
                }
              )
            : null
          return h(
            'div',
            { class: 'flex items-center gap-1.5' },
            [
              h(UiAmount, {
                value: row.currentValue,
                options: { includeZero: true },
              }),
              warnEl,
              navLinkBtn(
                `/investments/assets/${row.id}/history`,
                'i-lucide-history',
                'Historia wartości'
              ),
            ].filter(Boolean)
          )
        },
      },
      costBasis: {
        mapValue: (_, row) =>
          h('div', { class: 'flex items-center gap-1.5' }, [
            row.costBasis > 0
              ? h(UiAmount, { value: row.costBasis })
              : h('span', '—'),
            navLinkBtn(
              `/investments/assets/${row.id}/transactions`,
              'i-lucide-list',
              'Historia transakcji'
            ),
          ]),
      },
      profit: {
        mapValue: (_, row) =>
          profitCell(row.profit, row.profitPercent, () =>
            formatCurrency(row.profit, { includeZero: true })
          ),
      },
      profitPercent: {
        mapValue: (_, row) =>
          profitCell(row.profit, row.profitPercent, () =>
            formatSignedPercent(row.profitPercent)
          ),
      },
    }
  ),
  createActionColumn<Asset>('Akcje', [
    {
      icon: 'i-lucide-shopping-cart',
      tooltip: 'Kup / Sprzedaj',
      color: 'warning',
      onClick: openBuyModal,
    },
    { edit: true, onClick: openEditAsset },
    { delete: true, onClick: openDeleteAsset },
  ]),
]

const table = useTemplateRef('table')
const columnVisibility = useLocalStorage('table-columns-investments-assets', {})

defineExpose({ openCreateAsset, table, columnVisibility })
</script>

<template>
  <div class="mt-4">
    <UTable
      ref="table"
      v-model:column-visibility="columnVisibility"
      :data="props.assets"
      :columns="assetColumns"
      :loading="props.loading"
      :empty="props.loading ? 'Ładowanie...' : 'Brak aktywów do wyświetlenia'"
    />
  </div>
</template>
