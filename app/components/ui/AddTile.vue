<script setup lang="ts">
defineProps<{ label: string }>()
</script>

<template>
  <button
    type="button"
    class="flex flex-col items-center justify-center gap-1.5 px-4 py-5 rounded-xl border border-dashed border-accented text-sm text-muted hover:text-mm-violet-light hover:border-primary/50 hover:bg-primary/5 transition-colors cursor-pointer"
  >
    <UIcon name="i-lucide-plus" class="size-5" />
    <span class="font-medium">{{ label }}</span>
  </button>
</template>
