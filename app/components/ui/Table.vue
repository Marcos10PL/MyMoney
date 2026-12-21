<script setup lang="ts" generic="T extends Record<string, any>">
import type { TableColumn, TableRow } from '@nuxt/ui'
import { UiSkeletonText } from '#components'

defineOptions({ inheritAttrs: false })
const {
  data,
  columns,
  skeleton = false,
  loading = false,
  skeletonRows = 3,
  skeletonCells = {},
  skeletonWidth = 'w-20',
} = defineProps<{
  data: T[]
  columns: TableColumn<T>[]
  skeleton?: boolean
  loading?: boolean
  skeletonRows?: number
  skeletonCells?: SkeletonCells
  skeletonWidth?: string
}>()
defineSlots<
  Record<
    string,
    (props: { row: TableRow<T> } & Record<string, unknown>) => unknown
  >
>()
const slots = useSlots()

const placeholders = computed(() => skeleton || (loading && !data.length))

const placeholderRows = computed(() =>
  Array.from(
    { length: skeletonRows },
    (_, i) => ({ id: `skeleton-${i}` }) as unknown as T
  )
)
const placeholderColumns = computed<TableColumn<T>[]>(() =>
  columns.map((c) => {
    const id = c.id ?? ('accessorKey' in c ? String(c.accessorKey) : '')
    const td = c.meta?.class?.td
    const end = typeof td === 'string' && td.includes('text-right')
    const own = skeletonCells[id]
    const width = typeof own === 'string' ? own : skeletonWidth
    const cell =
      own === null
        ? () => null
        : typeof own === 'function'
          ? own
          : () => h(UiSkeletonText, { width, class: end && 'justify-end' })
    return { ...c, cell }
  })
)
const shownSlots = computed(() =>
  Object.keys(slots).filter(
    (name) => !placeholders.value || !name.endsWith('-cell')
  )
)
</script>

<template>
  <UTable
    v-bind="$attrs"
    :data="placeholders ? placeholderRows : data"
    :columns="placeholders ? placeholderColumns : columns"
    :loading
  >
    <template v-for="name in shownSlots" :key="name" #[name]="scope">
      <slot :name="name" v-bind="scope" />
    </template>
  </UTable>
</template>
