<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'

defineProps<{
  data: AssetYearlyPerf[]
  loading?: boolean
}>()

const columns = createColumns<AssetYearlyPerf & Record<string, unknown>>(
  ['year', 'startValue', 'netInvested', 'endValue', 'gain', 'returnPercent'],
  {
    startValue: { isCurrency: true },
    endValue: { isCurrency: true },
    netInvested: { isCurrency: true },
    gain: {
      mapValue: (_, r) =>
        trendCell(r.gain as number | null, () =>
          formatCurrency(r.gain, { includeZero: true, signed: true })
        ),
    },
    returnPercent: {
      mapValue: (_, r) =>
        trendCell(r.returnPercent as number | null, () =>
          formatSignedPercent(r.returnPercent)
        ),
    },
  }
) as TableColumn<AssetYearlyPerf>[]
</script>

<template>
  <UTable
    :data="data"
    :columns="columns"
    :loading="loading"
    :empty="
      loading ? 'Ładowanie…' : 'Brak danych - dodaj pomiary wartości rynkowej'
    "
  />
</template>
