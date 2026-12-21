<script setup lang="ts">
const { loading = false } = defineProps<{
  data: AssetYearlyPerf[]
  loading?: boolean
}>()

const columns = createColumns<AssetYearlyPerf>(
  ['year', 'startValue', 'netInvested', 'endValue', 'gain'],
  {
    startValue: { isCurrency: true },
    endValue: { isCurrency: true },
    netInvested: { isCurrency: true },
  }
)
</script>

<template>
  <UiTable
    :data="data"
    :columns="columns"
    :skeleton="loading"
    :skeleton-rows="2"
    empty="Brak danych - dodaj pomiary wartości rynkowej"
  >
    <template #gain-cell="{ row }">
      <span v-if="row.original.gain === null" class="text-muted">—</span>
      <span v-else :class="netClass(row.original.gain)">
        <UiAmount
          :value="row.original.gain"
          :options="{ includeZero: true, signed: true }"
        />
        <span v-if="row.original.returnPercent !== null" class="ms-1.5 text-xs">
          {{ formatSignedPercent(row.original.returnPercent) }}
        </span>
      </span>
    </template>
  </UiTable>
</template>
