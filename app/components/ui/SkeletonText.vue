<script setup lang="ts">
const { width = 'w-24' } = defineProps<{ width?: string }>()
</script>

<template>
  <div class="flex items-center" aria-hidden="true">
    <USkeleton class="h-[0.7em]" :class="width" />&#8203;
  </div>
</template>
