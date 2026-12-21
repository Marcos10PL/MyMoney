<script setup lang="ts">
defineProps<{
  tiles: {
    label: string
    value: number
    icon: string
    box: string
    text: string
    signed?: boolean
  }[]
  loading?: boolean
}>()
</script>

<template>
  <UiPanel
    title="Podsumowanie"
    info="Liczone dla wybranego okresu i aktywnych filtrów."
  >
    <ul class="divide-y divide-default">
      <UiListRow
        v-for="tile in tiles"
        :key="tile.label"
        :title="tile.label"
        :icon="tile.icon"
        :icon-class="tile.box"
        title-class="text-sm text-muted"
      >
        <template #trailing>
          <UiSkeletonText
            v-if="loading"
            class="text-lg font-bold"
            width="w-24"
          />
          <span
            v-else
            class="text-lg font-bold whitespace-nowrap"
            :class="tile.text"
          >
            <UiAmount
              :value="tile.value"
              :options="{ includeZero: true, signed: tile.signed }"
            />
          </span>
        </template>
      </UiListRow>
    </ul>

    <slot />
  </UiPanel>
</template>
