<script setup lang="ts">
defineProps<{ label: string; count: number }>()
const emit = defineEmits<{ clear: [] }>()
</script>

<template>
  <div class="flex items-center gap-2 mb-3 min-h-6">
    <h3 class="mm-label">{{ label }}</h3>
    <UBadge
      v-if="count"
      :label="count"
      size="sm"
      variant="soft"
      class="rounded-full"
    />
    <UButton
      v-if="count"
      label="Wyczyść"
      size="xs"
      color="neutral"
      variant="link"
      class="ml-auto"
      @click="emit('clear')"
    />
  </div>
</template>
