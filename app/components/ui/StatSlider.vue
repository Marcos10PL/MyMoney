<script setup lang="ts">
export type Stat = {
  label: string
  icon: string
  box: string
  text: string
  signed?: boolean
} & ({ value: number } | { percent: number | null })

const { stats, loading = false } = defineProps<{
  stats: Stat[]
  loading?: boolean
}>()

const index = ref(0)
const shown = computed(() => stats[index.value % stats.length]!)
const next = computed(() => stats[(index.value + 1) % stats.length]!)
</script>

<template>
  <UCard :ui="{ body: 'p-3 sm:p-3 flex items-center gap-3' }">
    <span
      class="size-9 rounded-lg flex items-center justify-center shrink-0"
      :class="shown.box"
    >
      <UIcon :name="shown.icon" class="size-4" />
    </span>
    <span class="text-sm text-muted flex-1 min-w-0 truncate">
      {{ shown.label }}
    </span>
    <UiSkeletonText v-if="loading" class="text-lg font-bold" width="w-24" />
    <span
      v-else
      class="text-lg font-bold whitespace-nowrap shrink-0 tabular-nums"
      :class="shown.text"
    >
      <template v-if="'percent' in shown">
        {{ formatWholePercent(shown.percent) }}
      </template>
      <UiAmount
        v-else
        :value="shown.value"
        :options="{ includeZero: true, signed: shown.signed }"
      />
    </span>
    <UButton
      icon="i-lucide-chevron-right"
      color="neutral"
      variant="ghost"
      :aria-label="`Pokaż: ${next.label}`"
      @click="index = (index + 1) % stats.length"
    />
  </UCard>
</template>
