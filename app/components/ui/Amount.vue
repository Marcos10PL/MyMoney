<script setup lang="ts">
const { hideAmounts } = storeToRefs(useUiStore())

const { value, compact } = defineProps<{
  value?: number | null
  options?: Parameters<typeof formatCurrency>[1]
  compact?: boolean
}>()
</script>

<template>
  <span
    v-if="hideAmounts"
    class="inline-block h-[1.1em] bg-accented align-middle w-[4.5em] rounded-md"
    ><span class="sr-only">kwota ukryta</span></span
  >
  <span v-else-if="compact" class="tabular-nums">{{
    formatCompact(value, { signed: options?.signed })
  }}</span>
  <span v-else class="tabular-nums">{{ formatCurrency(value, options) }}</span>
</template>
