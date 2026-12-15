<script setup lang="ts">
const { size = 32, iconOnly = false } = defineProps<{
  size?: number
  iconOnly?: boolean
}>()

const LOGO_RATIO = 446 / 120
</script>

<template>
  <span
    class="block shrink-0 overflow-hidden"
    :style="{
      width: `${iconOnly ? size : Math.round(size * LOGO_RATIO)}px`,
      height: `${size}px`,
    }"
  >
    <img
      src="/logo.svg"
      alt="MyMoney"
      :height="size"
      :width="Math.round(size * LOGO_RATIO)"
      class="max-w-none"
    />
  </span>
</template>
