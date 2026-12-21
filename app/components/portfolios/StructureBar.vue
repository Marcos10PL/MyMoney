<script setup lang="ts">
const { sections = [], loading = false } = defineProps<{
  sections?: PortfolioSection[]
  loading?: boolean
}>()
</script>

<template>
  <div v-if="loading" class="space-y-2">
    <USkeleton class="h-2 rounded-full" />
    <div class="flex gap-3">
      <UiSkeletonText
        v-for="i in 3"
        :key="i"
        class="text-caption"
        width="w-16"
      />
    </div>
  </div>
  <div v-else-if="sections.length" class="space-y-2">
    <div class="flex h-2 gap-0.5 overflow-hidden rounded-full bg-elevated">
      <div
        v-for="(s, i) in sections"
        v-show="s.actualPercent > 0"
        :key="s.id"
        class="h-full first:rounded-s-full last:rounded-e-full"
        :style="{ width: `${s.actualPercent}%`, background: sectionColor(i) }"
      />
    </div>
    <ul class="flex flex-wrap gap-x-3 gap-y-1 text-caption text-muted">
      <li
        v-for="(s, i) in sections"
        :key="s.id"
        class="flex items-center gap-1.5"
      >
        <span
          class="size-2 rounded-sm shrink-0"
          :style="{ background: sectionColor(i) }"
        />
        <span class="truncate">{{ sectionName(s) }}</span>
        <span class="tabular-nums" :class="s.isDrifting && 'text-warning'">
          {{ formatPercent(s.actualPercent, 0) }}%
        </span>
      </li>
    </ul>
  </div>
</template>
