<script setup lang="ts">
defineProps<{ value: number }>()
</script>

<template>
  <p
    v-if="roundTo(value)"
    class="text-caption font-normal text-muted whitespace-nowrap"
  >
    w tym korekty
    <UiAmount :value :options="{ signed: true }" />
  </p>
</template>
