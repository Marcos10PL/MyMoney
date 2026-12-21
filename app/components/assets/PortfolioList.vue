<script setup lang="ts">
export type AssetInPortfolio = {
  id: string
  to: string
  name: string
  group: string | null
  value: number
  whole: boolean
  share: number | null
  target: number | null
}
const { items = [], loading = false } = defineProps<{
  items?: AssetInPortfolio[]
  loading?: boolean
}>()
const emit = defineEmits<{ open: [] }>()

const subtitle = (p: AssetInPortfolio) =>
  [
    p.group,
    p.whole ? 'w całości' : 'część',
    p.share !== null && `${formatPercent(p.share)}% portfela`,
    p.target !== null && `cel ${formatPercent(p.target, 0)}%`,
  ]
    .filter(Boolean)
    .join(' · ')

const go = (p: AssetInPortfolio) => {
  emit('open')
  navigateTo(p.to)
}
</script>

<template>
  <ul class="divide-y divide-default">
    <template v-if="loading">
      <UiListRow v-for="i in 2" :key="i" loading subtitle="" @click="() => {}">
        <template #trailing><span /></template>
      </UiListRow>
    </template>
    <UiListRow
      v-for="p in items"
      v-else
      :key="p.id"
      :title="p.name"
      :subtitle="subtitle(p)"
      @click="go(p)"
    >
      <template #trailing>
        <UiAmount
          class="text-sm font-semibold text-highlighted tabular-nums"
          :value="p.value"
          :options="{ includeZero: true }"
        />
      </template>
    </UiListRow>
  </ul>
</template>
