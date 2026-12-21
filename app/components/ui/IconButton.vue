<script setup lang="ts">
defineOptions({ inheritAttrs: false })
defineProps<{ icon: string; label: string }>()
</script>

<template>
  <UTooltip :text="label" ignore-non-keyboard-focus>
    <UButton :icon :aria-label="label" v-bind="$attrs" />
  </UTooltip>
</template>
