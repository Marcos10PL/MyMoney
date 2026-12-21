<script setup lang="ts">
export type Figure = {
  value?: string
  amount?: number
  signed?: boolean
  percent?: number | null
  class?: string
  note?: string
}
const { tone = 'text-toned' } = defineProps<{ figure: Figure; tone?: string }>()
</script>

<template>
  <span class="tabular-nums" :class="figure.class || tone">
    <UiAmount
      v-if="figure.amount !== undefined"
      :value="figure.amount"
      :options="{ includeZero: true, signed: figure.signed }"
    />

    <template v-else>{{ figure.value }}</template>

    <span v-if="figure.percent != null" class="ms-1.5 text-xs">
      {{ formatSignedPercent(figure.percent) }}
    </span>
    <span v-if="figure.note" class="sr-only">, {{ figure.note }}</span>
  </span>
</template>
