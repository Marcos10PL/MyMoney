<script setup lang="ts">
const { values, color = 'currentColor' } = defineProps<{
  values: number[]
  color?: string
}>()

const points = computed(() => {
  if (values.length < 2) return ''
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = max - min || 1
  const step = 100 / (values.length - 1)
  return values
    .map(
      (v, i) =>
        `${(i * step).toFixed(2)},${(28 - ((v - min) / range) * 26).toFixed(2)}`
    )
    .join(' ')
})
</script>

<template>
  <svg
    v-if="points"
    viewBox="0 0 100 30"
    preserveAspectRatio="none"
    class="overflow-visible"
    aria-hidden="true"
  >
    <polyline
      :points="points"
      fill="none"
      :style="{ stroke: color }"
      stroke-width="2"
      stroke-linejoin="round"
      stroke-linecap="round"
      vector-effect="non-scaling-stroke"
    />
  </svg>
</template>
