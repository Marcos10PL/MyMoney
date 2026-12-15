<script setup lang="ts">
defineProps<{
  title?: string
  linkLabel?: string
  linkTo?: string
  addLabel?: string
}>()
const emit = defineEmits<{ add: [] }>()
</script>

<template>
  <UCard
    :ui="{
      root: '@container h-full flex flex-col',
      body: 'p-5 sm:p-5 flex-1 flex flex-col',
    }"
  >
    <div class="flex items-center justify-between gap-3 mb-3 min-h-7">
      <div class="flex items-center gap-2 min-w-0">
        <h2 v-if="title" class="mm-label whitespace-nowrap">{{ title }}</h2>
        <UTooltip v-if="addLabel" :text="addLabel">
          <UButton
            icon="i-lucide-plus"
            size="xs"
            variant="soft"
            square
            :aria-label="addLabel"
            @click="emit('add')"
          />
        </UTooltip>
        <slot name="title-extra" />
      </div>
      <div class="flex items-center gap-3">
        <slot name="actions" />
        <NuxtLink
          v-if="linkLabel && linkTo"
          :to="linkTo"
          class="text-[13px] font-medium text-mm-violet-light hover:text-highlighted transition-colors"
        >
          {{ linkLabel }} →
        </NuxtLink>
      </div>
    </div>
    <slot />
  </UCard>
</template>
