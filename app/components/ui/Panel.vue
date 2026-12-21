<script setup lang="ts">
import type { RouteLocationRaw } from 'vue-router'
import type { DropdownMenuItem } from '@nuxt/ui'

const props = defineProps<{
  title?: string
  info?: string
  linkLabel?: string
  linkTo?: RouteLocationRaw
  addLabel?: string
  addItems?: DropdownMenuItem[]
}>()
const emit = defineEmits<{ add: [] }>()
const slots = useSlots()

const hasHeader = computed(
  () =>
    !!props.title ||
    !!props.addLabel ||
    !!(props.linkLabel && props.linkTo) ||
    !!slots['title-extra'] ||
    !!slots.actions
)
</script>

<template>
  <UCard
    :ui="{
      root: '@container h-full flex flex-col',
      body: 'p-5 sm:p-5 flex-1 flex flex-col',
    }"
  >
    <div
      v-if="hasHeader"
      class="flex items-center justify-between gap-3 not-last:mb-3 min-h-7"
    >
      <div class="flex items-center gap-2 min-w-0">
        <span v-if="title" class="flex items-center gap-1">
          <h2 class="mm-label whitespace-nowrap">{{ title }}</h2>
          <UiInfoPopover
            v-if="info"
            :description="info"
            variant="ghost"
            size="xs"
            align="start"
          />
        </span>
        <UiAddButton
          v-if="addLabel"
          :label="addLabel"
          :items="addItems"
          @click="emit('add')"
        />
        <slot name="title-extra" />
      </div>
      <div class="flex items-center gap-3">
        <slot name="actions" />
        <NuxtLink
          v-if="linkLabel && linkTo"
          :to="linkTo"
          class="text-[13px] font-medium text-mm-violet-light hover:text-highlighted transition-colors"
        >
          {{ linkLabel }} <span aria-hidden="true">→</span>
        </NuxtLink>
      </div>
    </div>
    <slot />
  </UCard>
</template>
