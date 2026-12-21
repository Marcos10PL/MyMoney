<script setup lang="ts">
const { track = 'h-5 bg-default' } = defineProps<{
  row: CategoryStat
  max: number
  barClass: string
  suffix?: string
  track?: string
}>()
</script>

<template>
  <span class="text-sm text-highlighted truncate">{{ row.name }}</span>
  <span class="rounded-md overflow-hidden" :class="track">
    <span
      class="block h-full rounded-md transition-[width] duration-500"
      :class="barClass"
      :style="{ width: `${Math.max((row.total / max) * 100, 2)}%` }"
    />
  </span>
  <span class="whitespace-nowrap">
    <span class="text-sm font-semibold text-highlighted">
      <UiAmount :value="row.total" :options="{ fractionDigits: 0 }" />
    </span>
    <span v-if="suffix" class="text-caption text-dimmed ml-1">{{
      suffix
    }}</span>
    <slot />
  </span>
</template>
