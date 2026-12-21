<script setup lang="ts">
// inset: on a bg-mm-inset box, where the usual bar is the same colour
const { width = 'w-24', inset = false } = defineProps<{
  width?: string
  inset?: boolean
}>()
</script>

<template>
  <div class="flex items-center" aria-hidden="true">
    <UiSkeleton
      class="h-[0.7em]"
      :class="[width, inset && 'bg-accented']"
    />&#8203;
  </div>
</template>
