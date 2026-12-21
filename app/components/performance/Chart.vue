<script setup lang="ts">
import type { ApexOptions } from 'apexcharts'

const props = defineProps<{
  snapshots: ValuePoint[]
  transactions?: Trade[]
  loading?: boolean
}>()

const RANGES = [
  { label: '1M', months: 1 },
  { label: '3M', months: 3 },
  { label: '6M', months: 6 },
  { label: '1R', months: 12 },
  { label: '3L', months: 36 },
  { label: 'Max', months: null },
] as const

const range = ref<(typeof RANGES)[number]['label']>('Max')

const cutoff = computed(() => {
  const months = RANGES.find((r) => r.label === range.value)?.months
  if (!months) return null
  const d = new Date()
  d.setMonth(d.getMonth() - months)
  return toIsoDay(d)
})

const points = computed(() => {
  const c = cutoff.value
  return c ? props.snapshots.filter((s) => s.date >= c) : props.snapshots
})

const sortedTx = computed(() =>
  [...(props.transactions ?? [])].sort((a, b) => a.date.localeCompare(b.date))
)

// the money put in up to each point (all of it, not only in the range)
const invested = computed(() => {
  const tx = sortedTx.value
  if (!tx.length) return []
  let sum = 0
  let i = 0
  return points.value.map((s) => {
    while (i < tx.length && tx[i]!.date <= s.date) {
      sum += isBuy(tx[i]!) ? tx[i]!.amount : -tx[i]!.amount
      i++
    }
    return sum
  })
})

// the range's gain: value change less money put in, on start plus that money
const periodStats = computed(() => {
  const d = points.value
  if (d.length < 2) return null
  const first = d[0]!
  const last = d.at(-1)!

  const fromStart =
    first === props.snapshots[0] &&
    sortedTx.value.some((t) => t.date <= first.date)

  const startValue = fromStart ? 0 : first.value
  const net = netInvested(
    sortedTx.value.filter(
      (t) => (fromStart || t.date > first.date) && t.date <= last.date
    )
  )
  return periodReturn(startValue, last.value, net)
})

const series = computed(() => [
  {
    name: 'Wartość',
    data: points.value.map((s) => ({
      x: new Date(s.date).getTime(),
      y: s.value,
    })),
  },
  ...(invested.value.length
    ? [
        {
          name: 'Wpłacony kapitał',
          data: points.value.map((s, i) => ({
            x: new Date(s.date).getTime(),
            y: invested.value[i]!,
          })),
        },
      ]
    : []),
])

// a buy or a sell sits on the value line at its day (the last point before)
const markers = computed(() => {
  const d = points.value
  if (d.length < 2) return []
  return sortedTx.value
    .filter((t) => t.date >= d[0]!.date && t.date <= d.at(-1)!.date)
    .map((t) => ({
      t,
      at: d.filter((s) => s.date <= t.date).at(-1) ?? d[0]!,
    }))
})

const axisLabel = (ts: number) =>
  new Date(ts).toLocaleDateString('pl-PL', {
    month: 'short',
    ...((RANGES.find((r) => r.label === range.value)?.months ?? 99) > 12 && {
      year: '2-digit',
    }),
  })

const { palette, money, describe, areaOptions } = useChartTheme()

const options = computed<ApexOptions>(() => {
  const area = areaOptions(
    axisLabel,
    false,
    describe(
      'Wartość',
      points.value.map((p) => p.value)
    )
  )
  return {
    ...area,
    // the second series: what went in, as a dashed step line
    colors: [palette.value.line, palette.value.cost],
    stroke: {
      curve: ['smooth', 'stepline'],
      width: [2.5, 1.5],
      dashArray: [0, 4],
    },
    fill: {
      ...area.fill,
      type: ['gradient', 'solid'],
      opacity: [1, 0],
      gradient: {
        ...area.fill.gradient,
        colorStops: [area.fill.gradient.colorStops],
      },
    },
    annotations: {
      points: markers.value.map(({ t, at }) => ({
        x: new Date(at.date).getTime(),
        y: at.value,
        marker: {
          size: 4,
          fillColor: isBuy(t) ? palette.value.gain : palette.value.loss,
          strokeColor: palette.value.marker,
          strokeWidth: 2,
        },
      })),
    },
    tooltip: {
      shared: true,
      custom: ({ dataPointIndex }: { dataPointIndex: number }) => {
        const p = points.value[dataPointIndex]
        if (!p) return ''
        const cost = invested.value[dataPointIndex]
        const prev = points.value[dataPointIndex - 1]?.date ?? ''
        const trades = sortedTx.value
          .filter((t) => t.date > prev && t.date <= p.date)
          .map(
            (t) =>
              `<div style="color:${isBuy(t) ? palette.value.gain : palette.value.loss}">${isBuy(t) ? 'Zakup' : 'Sprzedaż'} ${money(t.amount)}</div>`
          )
          .join('')
        return `<div class="mm-chart-tip"><div>${formatDate(p.date)}</div><strong>${money(p.value)}</strong>${
          cost !== undefined ? `<div>wpłacone ${money(cost)}</div>` : ''
        }${trades}</div>`
      },
    },
  }
})
</script>

<template>
  <div class="w-full">
    <div class="flex flex-wrap items-center justify-between gap-3 mb-3">
      <p
        v-if="periodStats"
        class="text-sm tabular-nums"
        :class="netClass(periodStats.gain)"
      >
        <span class="text-muted">Zwrot w okresie </span>
        <UiAmount
          :value="periodStats.gain"
          :options="{ includeZero: true, signed: true }"
        />
        <span v-if="periodStats.percent !== null" class="ms-1.5 text-xs">
          {{ formatSignedPercent(periodStats.percent) }}
        </span>
      </p>
      <UTabs
        v-model="range"
        :items="RANGES.map((r) => ({ label: r.label, value: r.label }))"
        :content="false"
        size="xs"
        class="w-full @lg/main:w-auto ms-auto"
        aria-label="Zakres wykresu"
      />
    </div>

    <div class="h-64 -mx-1">
      <ClientOnly>
        <UiSkeleton v-if="loading" class="h-full w-full rounded-xl" />
        <apexchart
          v-else-if="points.length > 1"
          type="area"
          height="100%"
          :options="options"
          :series="series"
        />
        <div
          v-else
          class="h-full flex items-center justify-center text-sm text-dimmed rounded-xl border border-dashed border-default"
        >
          {{
            snapshots.length < 2
              ? 'Potrzeba co najmniej 2 wycen, żeby narysować wykres'
              : 'Brak danych w tym okresie'
          }}
        </div>
        <template #fallback>
          <UiSkeleton class="h-full w-full rounded-xl" />
        </template>
      </ClientOnly>
    </div>

    <ul class="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-caption text-muted">
      <li class="flex items-center gap-1.5">
        <span class="w-3 h-0.5 rounded-full bg-primary" /> Wartość
      </li>
      <li class="flex items-center gap-1.5">
        <span class="w-3 border-t border-dashed border-current" /> Wpłacony
        kapitał
      </li>
      <li class="flex items-center gap-1.5">
        <span class="size-2 rounded-full bg-mm-gain" /> Zakup
      </li>
      <li class="flex items-center gap-1.5">
        <span class="size-2 rounded-full bg-mm-loss" /> Sprzedaż
      </li>
    </ul>
  </div>
</template>
