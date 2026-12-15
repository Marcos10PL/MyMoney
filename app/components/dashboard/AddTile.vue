<script setup lang="ts">
defineProps<{ label: string; hint?: string }>()
</script>

<template>
  <button
    type="button"
    class="flex items-center justify-center rounded-xl border border-dashed border-accented text-sm text-muted hover:text-mm-violet-light hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
    :class="hint ? 'flex-col gap-1.5' : 'gap-2'"
  >
    <UIcon name="i-lucide-plus" :class="hint ? 'size-5' : 'size-4'" />
    <span :class="{ 'font-medium': hint }">{{ label }}</span>
    <span v-if="hint" class="text-caption text-dimmed">{{ hint }}</span>
  </button>
</template>
