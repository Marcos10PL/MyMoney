<script setup lang="ts">
import type { TableColumn, TableRow } from '@nuxt/ui'
import type { Figure } from './Figure.vue'

const { sections, loading = false } = defineProps<{
  sections: PortfolioSection[]
  loading?: boolean
}>()

const emit = defineEmits<{
  add: [group: PortfolioSection]
  edit: [group: PortfolioSection]
  delete: [group: PortfolioSection]
  editItem: [section: PortfolioSection, item: PortfolioItem]
  removeItem: [item: PortfolioItem]
}>()

const single = (s: PortfolioSection) =>
  s.name === null && s.items.length === 1 ? s.items[0]! : null

type Row = {
  id: string
  section: PortfolioSection
  index: number
  item?: PortfolioItem
  children?: Row[]
}
const rows = computed<Row[]>(() =>
  sections.map((s, index) => {
    const item = single(s)
    return {
      id: s.id,
      section: s,
      index,
      item: item ?? undefined,
      children: item
        ? undefined
        : s.items.map((i) => ({ id: i.id, section: s, index, item: i })),
    }
  })
)
const expanded = ref<Record<string, boolean>>({})

const onSelect = (_e: Event, row: TableRow<Row>) => {
  if (loading) return
  if (row.getCanExpand()) row.toggleExpanded()
  else if (row.original.item)
    emit('editItem', row.original.section, row.original.item)
  else emit('add', row.original.section)
}

const isSub = (r: Row) => !!r.item && single(r.section) !== r.item
const rowValue = (r: Row) => (isSub(r) ? r.item!.value : r.section.value)
const overBy = (r: Row) => r.item?.overAllocatedBy ?? null

const FIGURE_COLUMNS = [
  { id: 'cost', label: 'Wkład' },
  { id: 'return', label: 'Zwrot' },
  { id: 'share', label: 'Udział' },
  { id: 'target', label: 'Cel' },
  { id: 'drift', label: 'Odchylenie' },
] as const
type FigureId = (typeof FIGURE_COLUMNS)[number]['id']

const itemFigures = (i: PortfolioItem): Partial<Record<FigureId, Figure>> => ({
  cost: { amount: i.costBasis },
  return:
    i.holding.kind === HOLDING_KINDS.ASSET
      ? {
          amount: i.gain,
          signed: true,
          percent: i.gainPercent,
          class: netClass(i.gain),
        }
      : undefined,
})

const figureOf = (r: Row, id: FigureId): Figure =>
  (isSub(r) ? itemFigures(r.item!) : sectionFigures(r.section))[id] ?? {
    value: '',
  }

const right = { th: 'text-right', td: 'text-right' }

const columns: TableColumn<Row>[] = [
  { id: 'name', header: 'Nazwa' },
  { id: 'value', header: 'Wartość', meta: { class: right } },
  ...FIGURE_COLUMNS.map((c) => ({
    id: c.id,
    header: c.label,
    meta: { class: right },
  })),
  { id: 'actions', header: actionsHeader, meta: { class: { td: 'w-0' } } },
]

const SKELETON_CELLS: SkeletonCells = {
  name: () => entrySkeleton('w-36', 'w-24', 'size-2.5 rounded-sm', 'gap-2.5'),
  value: 'w-20',
  actions: null,
}

const target = (s: PortfolioSection) =>
  s.targetPercent === null
    ? '—'
    : `${formatPercent(s.targetPercent, 0)}%${s.maxDeviation ? ` ±${formatPercent(s.maxDeviation, 0)} p.p.` : ''}`
const subtitle = (s: PortfolioSection) => {
  const item = single(s)
  if (item) return portfolioItemSubtitle(item)
  const n = s.items.length
  return n
    ? `Grupa · ${n} ${plural(n, ['pozycja', 'pozycje', 'pozycji'])}`
    : 'Grupa · pusta, kliknij, żeby dodać'
}

const sectionFigures = (s: PortfolioSection): Record<FigureId, Figure> => ({
  cost: { amount: s.costBasis },
  return:
    single(s)?.holding.kind === HOLDING_KINDS.ACCOUNT
      ? { value: '—' }
      : {
          amount: s.gain,
          signed: true,
          percent: s.gainPercent,
          class: netClass(s.gain),
        },
  share: { value: `${formatPercent(s.actualPercent)}%` },
  target: { value: target(s) },
  drift: {
    value: s.drift === null ? '—' : formatSignedPercent(s.drift, 1, ' p.p.'),
    class: s.isDrifting ? 'text-mm-warning-text font-medium' : '',
    note: s.isDrifting ? 'poza tolerancją' : undefined,
  },
})

const itemMenu = (s: PortfolioSection, item: PortfolioItem) => [
  {
    label: 'Edytuj',
    icon: 'i-lucide-pencil',
    onSelect: () => emit('editItem', s, item),
  },
  {
    label: 'Usuń z portfela',
    icon: 'i-lucide-trash-2',
    danger: true,
    onSelect: () => emit('removeItem', item),
  },
]
const menu = (s: PortfolioSection) => {
  const item = single(s)
  if (item) return itemMenu(s, item)
  return [
    {
      label: 'Dodaj do grupy',
      icon: 'i-lucide-plus',
      onSelect: () => emit('add', s),
    },
    {
      label: 'Edytuj grupę',
      icon: 'i-lucide-pencil',
      onSelect: () => emit('edit', s),
    },
    {
      label: 'Usuń grupę',
      icon: 'i-lucide-trash-2',
      danger: true,
      onSelect: () => emit('delete', s),
    },
  ]
}

const overText = (by: number) =>
  `Części tego w portfelach przekraczają razem jego wartość o ${formatCurrency(by)}`
</script>

<template>
  <div>
    <div class="-mx-5">
      <UiTable
        v-model:expanded="expanded"
        :data="rows"
        :columns="columns"
        :skeleton="loading"
        :skeleton-cells="SKELETON_CELLS"
        skeleton-width="w-14"
        :get-sub-rows="(r: Row) => r.children"
        :get-row-id="(r: Row) => r.id"
        :ui="{ base: 'min-w-4xl' }"
        @select="onSelect"
      >
        <template #name-cell="{ row }">
          <div
            v-if="row.original.item && row.depth"
            class="ps-9 whitespace-nowrap"
          >
            <p class="text-toned">{{ row.original.item.holding.name }}</p>
            <p class="text-caption text-dimmed">
              {{ portfolioItemSubtitle(row.original.item) }}
            </p>
          </div>
          <div v-else class="flex items-center gap-2.5">
            <UIcon
              v-if="!row.original.item"
              :name="
                row.getCanExpand() ? 'i-lucide-chevron-right' : 'i-lucide-plus'
              "
              class="size-4 text-dimmed shrink-0 -ms-1 transition-transform"
              :class="row.getIsExpanded() && 'rotate-90'"
            />
            <span v-if="!row.original.item" class="sr-only">{{
              !row.getCanExpand()
                ? 'pusta, dodaj'
                : row.getIsExpanded()
                  ? 'rozwinięte'
                  : 'zwinięte'
            }}</span>
            <span
              class="size-2.5 rounded-sm shrink-0"
              :style="{ background: sectionColor(row.original.index) }"
            />
            <div class="min-w-0">
              <p class="font-medium text-highlighted">
                {{ sectionName(row.original.section) }}
              </p>
              <p class="text-caption text-dimmed">
                {{ subtitle(row.original.section) }}
              </p>
            </div>
          </div>
        </template>

        <template #value-cell="{ row }">
          <span class="inline-flex items-center gap-1.5">
            <UTooltip
              v-if="overBy(row.original) != null"
              :text="overText(overBy(row.original)!)"
            >
              <UIcon name="i-lucide-triangle-alert" class="size-4 text-error" />
            </UTooltip>
            <span v-if="overBy(row.original) != null" class="sr-only">
              {{ overText(overBy(row.original)!) }}
            </span>
            <UiAmount
              :class="
                row.depth ? 'text-toned' : 'font-semibold text-highlighted'
              "
              :value="rowValue(row.original)"
              :options="{ includeZero: true }"
            />
          </span>
        </template>

        <template
          v-for="c in FIGURE_COLUMNS"
          :key="c.id"
          #[`${c.id}-cell`]="{ row }"
        >
          <PortfoliosFigure
            :figure="figureOf(row.original, c.id)"
            :tone="row.depth ? 'text-dimmed' : 'text-muted'"
          />
        </template>

        <template #actions-cell="{ row }">
          <div class="flex justify-end" @click.stop>
            <UiRowMenu
              :actions="
                row.original.item
                  ? itemMenu(row.original.section, row.original.item)
                  : menu(row.original.section)
              "
            />
          </div>
        </template>
      </UiTable>
    </div>
  </div>
</template>
