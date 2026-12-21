<script setup lang="ts">
const { as = 'p' } = defineProps<{ as?: string }>()
</script>

<template>
  <component :is="as" class="text-sm text-dimmed my-auto py-8 text-center">
    <slot />
  </component>
</template>
