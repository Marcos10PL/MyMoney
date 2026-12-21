import { h } from 'vue'
import type { TableColumn } from '@nuxt/ui'
import type { Column } from '@tanstack/vue-table'
import type { VNode } from 'vue'
import { UButton, UiSkeleton, UiAmount, UiSkeletonText } from '#components'

export const createColumns = <T extends Record<string, unknown>>(
  fields: string[],
  options: Partial<Record<keyof T & string, ColumnOptions<T>>> = {}
): TableColumn<T>[] =>
  fields
    .filter((key) => key !== 'id')
    .map((key) => {
      const opts: ColumnOptions<T> = options[key] ?? {}
      const header = COLUMN_LABELS[key] ?? key

      const headerCell = opts.isSortable
        ? ({ column }: { column: Column<T> }) =>
            h(UButton, {
              variant: 'ghost',
              color: 'neutral',
              size: 'xs',
              label: header,
              trailingIcon:
                column.getIsSorted() === 'asc'
                  ? 'i-lucide-arrow-up'
                  : column.getIsSorted() === 'desc'
                    ? 'i-lucide-arrow-down'
                    : 'i-lucide-arrow-up-down',
              class:
                '-mx-2 -my-1 text-(length:--text-caption) leading-(--text-caption--line-height) font-semibold text-muted',
              onClick: () => {
                if (!column.getIsSorted()) column.toggleSorting(false)
                else if (column.getIsSorted() === 'asc')
                  column.toggleSorting(true)
                else column.clearSorting()
              },
            })
        : header

      return {
        accessorKey: key,
        header: headerCell,
        cell: ({ row }) => {
          const raw = row.getValue(key)

          if (opts.mapValue) return opts.mapValue(raw, row.original)

          const value: VNode | string | null = opts.isDate
            ? formatDate(raw as string | null)
            : opts.isCurrency
              ? h(UiAmount, { value: raw != null ? Number(raw) : null })
              : (raw ?? '--').toString()

          return h('span', {}, value || '--')
        },
      }
    })

export const actionsHeader = () => h('span', { class: 'sr-only' }, 'Akcje')

// a width, a skeleton of its own, or null (an empty cell)
export type SkeletonCells = Record<string, string | (() => VNode) | null>

export const entrySkeleton = (
  name: string,
  caption: string,
  icon = 'size-9 rounded-lg',
  gap = 'gap-3'
) =>
  h('div', { class: ['flex items-center', gap] }, [
    h(UiSkeleton, { class: [icon, 'shrink-0'] }),
    h('div', { class: 'flex-1' }, [
      h(UiSkeletonText, { class: 'font-medium', width: name }),
      h(UiSkeletonText, { class: 'text-caption', width: caption }),
    ]),
  ])

type ColumnOptions<T> = {
  isSortable?: boolean
  mapValue?: (value: unknown, row: T) => VNode | string | null
  isDate?: boolean
  isCurrency?: boolean
}

const COLUMN_LABELS: Record<string, string> = {
  name: 'Nazwa',
  amount: 'Kwota',
  date: 'Data',
  year: 'Rok',
  startValue: 'Wartość początkowa',
  netInvested: 'Netto wpłacone',
  endValue: 'Wartość końcowa',
  gain: 'Zwrot',
}
