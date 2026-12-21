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
    role="group"
    :aria-label="category.name"
    class="relative min-w-0 flex items-center justify-between gap-3 rounded-lg border border-default bg-muted ps-3 pe-1.5 py-1.5 cursor-pointer transition-colors hover:border-primary/50 has-[[data-open]:focus-visible]:ring-2 has-[[data-open]:focus-visible]:ring-primary"
  >
    <button
      type="button"
      data-open
      class="min-w-0 text-start text-sm font-medium text-highlighted truncate outline-none cursor-pointer after:absolute after:inset-0 after:rounded-lg"
      @click="emit('edit')"
    >
      {{ category.name }}
    </button>
    <div class="relative flex gap-1 shrink-0">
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
