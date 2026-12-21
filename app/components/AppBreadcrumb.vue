<script setup lang="ts">
import type { BreadcrumbItem } from '@nuxt/ui'
import { NuxtLink } from '#components'

defineProps<{ items: BreadcrumbItem[] }>()

const TIP = 10

const shape = (first: boolean) =>
  first
    ? `polygon(0 0, calc(100% - ${TIP}px) 0, 100% 50%, calc(100% - ${TIP}px) 100%, 0 100%)`
    : `polygon(0 0, calc(100% - ${TIP}px) 0, 100% 50%, calc(100% - ${TIP}px) 100%, 0 100%, ${TIP}px 50%)`
</script>

<template>
  <nav aria-label="Ścieżka" class="flex min-w-0">
    <ol class="flex items-center min-w-0">
      <li
        v-for="(item, i) in items"
        :key="i"
        :class="i === items.length - 1 ? 'min-w-0' : 'shrink-0'"
        :style="{ marginLeft: i ? `-${TIP - 3}px` : undefined }"
      >
        <component
          :is="item.to && i < items.length - 1 ? NuxtLink : 'span'"
          :to="item.to"
          :aria-current="i === items.length - 1 ? 'page' : undefined"
          class="h-9 flex items-center gap-1.5 text-sm font-medium whitespace-nowrap transition-colors outline-none focus-visible:bg-accented focus-visible:text-highlighted focus-visible:underline"
          :class="[
            i === 0 ? 'rounded-l-md pl-3 pr-5' : 'pl-5 pr-5',
            i === items.length - 1
              ? 'bg-primary/15 dark:bg-primary/20 text-violet-700 dark:text-mm-violet-light'
              : 'bg-elevated text-toned hover:bg-accented hover:text-highlighted',
          ]"
          :style="{ clipPath: shape(i === 0) }"
        >
          <UIcon v-if="item.icon" :name="item.icon" class="size-4" />
          <span
            :class="item.icon && i === 0 ? 'sr-only' : 'truncate'"
            :title="i === items.length - 1 ? item.label : undefined"
          >
            {{ item.label }}
          </span>
        </component>
      </li>
    </ol>
  </nav>
</template>
