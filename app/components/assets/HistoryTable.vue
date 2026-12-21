<script setup lang="ts">
import type { TableColumn, TableRow } from '@nuxt/ui'

const uiStore = useUiStore()

export type HistoryFilter = 'all' | 'transactions' | 'valuations'

const {
  purchases,
  snapshots,
  filter = 'all',
  loading = false,
} = defineProps<{
  purchases: AssetPurchase[]
  snapshots: AssetSnapshot[]
  filter?: HistoryFilter
  loading?: boolean
}>()

const emit = defineEmits<{
  editPurchase: [row: AssetPurchase]
  editSnapshot: [row: AssetSnapshot]
  deletePurchase: [row: AssetPurchase]
  deleteSnapshot: [row: AssetSnapshot]
}>()

type Row = {
  id: string
  time: number
  date: string
  purchase?: AssetPurchase
  snapshot?: AssetSnapshot
  move?: ReturnType<typeof periodReturn>
}

// less what was bought in between: the market's move, not new money
const moves = computed(() => {
  const out = new Map<string, ReturnType<typeof periodReturn>>()
  snapshots.forEach((s, i) => {
    const prev = snapshots[i - 1]
    if (!prev) return
    const net = netInvested(
      purchases
        .filter((p) => p.date > prev.date && p.date <= s.date)
        .map((p) => ({ type: p.type, amount: Number(p.amount) }))
    )
    out.set(s.id, periodReturn(prev.value, s.value, net))
  })
  return out
})

const rows = computed<Row[]>(() => {
  const tx: Row[] =
    filter === 'valuations'
      ? []
      : purchases.map((p) => ({
          id: `t${p.id}`,
          time: new Date(p.date).getTime(),
          date: String(p.date),
          purchase: p,
        }))
  const val: Row[] =
    filter === 'transactions'
      ? []
      : snapshots.map((s) => ({
          id: `v${s.id}`,
          time: new Date(s.date).getTime(),
          date: s.date,
          snapshot: s,
          move: moves.value.get(s.id),
        }))

  return [...tx, ...val].sort(
    (a, b) => b.time - a.time || (a.snapshot ? -1 : 1)
  )
})

const PER_PAGE = 10
const page = ref(1)

watch(
  () => filter,
  () => (page.value = 1)
)
const shown = computed(() =>
  rows.value.slice((page.value - 1) * PER_PAGE, page.value * PER_PAGE)
)

const VALUATION = { icon: 'i-lucide-gauge', box: 'bg-primary/10 text-primary' }
const visual = (r: Row) =>
  r.purchase ? TRANSACTION_TYPE_VISUALS[r.purchase.type] : VALUATION

const VALUATION_MOVE_INFO =
  'Zmiana wartości względem poprzedniej wyceny, bez zakupów i sprzedaży z tego okresu'

const columns: TableColumn<Row>[] = [
  { id: 'entry', header: 'Wpis' },
  { id: 'amount', header: 'Kwota', meta: { class: { th: 'w-36' } } },
  { id: 'date', header: 'Data', meta: { class: { th: 'w-32' } } },
  { id: 'actions', header: actionsHeader, meta: { class: { th: 'w-16' } } },
]
const SKELETON_CELLS: SkeletonCells = {
  entry: () => entrySkeleton('w-32', 'w-24'),
  amount: 'w-24',
  actions: null,
}

const sign = (r: Row) =>
  r.purchase && !uiStore.hideAmounts
    ? TRANSACTION_TYPE_VISUALS[r.purchase.type].sign
    : ''

const onSelect = (_e: Event, row: TableRow<Row>) => {
  const { purchase, snapshot } = row.original
  if (loading) return
  if (purchase) emit('editPurchase', purchase)
  else if (snapshot) emit('editSnapshot', snapshot)
}
const onDelete = (r: Row) => {
  if (r.purchase) emit('deletePurchase', r.purchase)
  else if (r.snapshot) emit('deleteSnapshot', r.snapshot)
}
</script>

<template>
  <div class="-mx-5">
    <UiTable
      :data="shown"
      :columns="columns"
      :skeleton="loading"
      :skeleton-cells="SKELETON_CELLS"
      :get-row-id="(r: Row) => r.id"
      :ui="{
        ...PANEL_TABLE_UI,
        base: 'table-fixed w-full min-w-160',
        td: 'py-2.5',
      }"
      :empty="
        filter === 'valuations'
          ? 'Brak wycen'
          : filter === 'transactions'
            ? 'Brak transakcji'
            : 'Brak transakcji i wycen'
      "
      @select="onSelect"
    >
      <template #date-cell="{ row }">
        {{ formatDate(row.original.date) }}
      </template>

      <template #entry-cell="{ row }">
        <div class="flex items-center gap-3">
          <span
            class="size-9 rounded-lg flex items-center justify-center shrink-0"
            :class="visual(row.original).box"
          >
            <UIcon :name="visual(row.original).icon" class="size-4" />
          </span>
          <div class="min-w-0">
            <div class="flex items-center gap-1 min-w-0">
              <p class="font-medium text-highlighted truncate">
                {{ row.original.purchase?.name ?? 'Wycena' }}
              </p>
              <!-- -my-1: the 24px button must not stretch the 20px line -->
              <UiInfoPopover
                v-if="row.original.purchase?.description"
                :description="row.original.purchase.description"
                tooltip="Opis"
                variant="ghost"
                size="xs"
                align="start"
                class="shrink-0 -my-1"
              />
            </div>
            <p
              v-if="row.original.purchase"
              class="text-caption text-muted truncate"
            >
              <TransactionsSubtitleAccount
                :account="row.original.purchase.account"
              />
            </p>
            <p
              v-else-if="row.original.move"
              class="flex items-center text-caption tabular-nums"
              :class="netClass(row.original.move.gain)"
            >
              <UiAmount
                :value="row.original.move.gain"
                :options="{ includeZero: true, signed: true }"
              />
              <span
                v-if="row.original.move.percent != null"
                class="ms-1.5 text-xs"
                >{{ formatSignedPercent(row.original.move.percent) }}</span
              >
              <UiInfoPopover
                :description="VALUATION_MOVE_INFO"
                variant="ghost"
                size="xs"
                align="start"
                class="shrink-0 -my-1 ms-0.5"
              />
            </p>
            <p v-else class="text-caption text-muted">Pierwsza wycena</p>
          </div>
        </div>
      </template>

      <template #amount-cell="{ row }">
        <span
          class="font-semibold tabular-nums whitespace-nowrap text-highlighted"
        >
          {{ sign(row.original)
          }}<UiAmount
            :value="
              row.original.purchase
                ? Number(row.original.purchase.amount)
                : (row.original.snapshot?.value ?? 0)
            "
            :options="{ includeZero: true }"
          />
        </span>
      </template>

      <template #actions-cell="{ row }">
        <div class="flex justify-end">
          <UiActionButton
            action="delete"
            :subject="row.original.purchase?.name ?? 'Wycena'"
            @click="onDelete(row.original)"
          />
        </div>
      </template>
    </UiTable>
    <div
      v-if="!loading && rows.length > PER_PAGE"
      class="flex items-center justify-between gap-3 px-5 pt-3 border-t border-default"
    >
      <p class="text-caption text-muted tabular-nums">
        {{ (page - 1) * PER_PAGE + 1 }}–{{
          Math.min(page * PER_PAGE, rows.length)
        }}
        z {{ rows.length }}
      </p>
      <UPagination
        v-model:page="page"
        :items-per-page="PER_PAGE"
        :sibling-count="0"
        :total="rows.length"
        size="sm"
      />
    </div>
  </div>
</template>
