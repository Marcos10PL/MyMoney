<script setup lang="ts">
export type PeriodPreset = {
  key: string
  label: string
  group: number
  range: () => Period
}

const { presets } = defineProps<{
  presets: PeriodPreset[]
  active?: string
}>()
const emit = defineEmits<{ pick: [range: Period] }>()
</script>

<template>
  <ul
    class="flex md:flex-col flex-wrap gap-0.5 p-2 border-b md:border-b-0 md:border-r border-default"
  >
    <li
      v-for="(preset, i) in presets"
      :key="preset.key"
      :class="
        i && presets[i - 1]!.group !== preset.group
          ? 'md:mt-1 md:pt-1 md:border-t md:border-default'
          : ''
      "
    >
      <button
        type="button"
        class="w-full flex items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-sm text-left whitespace-nowrap transition-colors cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-primary"
        :class="
          active === preset.key
            ? 'bg-primary/15 text-mm-violet-light font-medium'
            : 'text-toned hover:bg-elevated hover:text-highlighted'
        "
        :aria-pressed="active === preset.key"
        @click="emit('pick', preset.range())"
      >
        {{ preset.label }}
        <UIcon
          v-if="active === preset.key"
          name="i-lucide-check"
          class="size-4 shrink-0 hidden md:block"
        />
      </button>
    </li>
  </ul>
</template>
