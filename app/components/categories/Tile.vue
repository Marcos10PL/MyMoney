<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'

const { category } = defineProps<{
  category: Category
  transactionsLink: RouteLocationRaw
}>()

const emit = defineEmits<{ edit: []; delete: [] }>()
</script>

<template>
  <div
    role="button"
    tabindex="0"
    class="min-w-0 flex items-center justify-between gap-3 rounded-lg border border-default bg-muted ps-3 pe-1.5 py-1.5 cursor-pointer transition-colors hover:border-primary/50 outline-none focus-visible:ring-2 focus-visible:ring-primary"
    @click="emit('edit')"
    @keydown.enter.self="emit('edit')"
  >
    <p class="min-w-0 text-sm font-medium text-highlighted truncate">
      {{ category.name }}
    </p>
    <!-- @click.stop: must not open the edit form too -->
    <div class="flex gap-1 shrink-0" @click.stop>
      <UiActionButton
        icon="i-lucide-list"
        label="Transakcje"
        :count="category.transactionsCount"
        :disabled="!category.transactionsCount"
        :to="transactionsLink"
      />
      <UiActionButton action="delete" @click="emit('delete')" />
    </div>
  </div>
</template>
