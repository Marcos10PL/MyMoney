<script setup lang="ts">
const {
  title,
  subtitle,
  icon,
  iconClass = 'bg-elevated text-toned',
  round = false,
  titleClass = 'text-sm font-medium text-highlighted',
  loading = false,
} = defineProps<{
  title?: string
  subtitle?: string
  icon?: string
  iconLabel?: string
  iconClass?: string
  round?: boolean
  titleClass?: string
  loading?: boolean
}>()
const emit = defineEmits<{ click: [] }>()

const slots = defineSlots<{
  icon?: () => unknown
  subtitle?: () => unknown
  trailing?: () => unknown
  actions?: () => unknown
}>()

const clickable = !!getCurrentInstance()?.vnode.props?.onClick
const stretched = clickable && !!slots.actions
const asButton = computed(() => clickable && !loading && !stretched)

const hasIcon = computed(() => icon !== undefined || !!slots.icon)
const hasSubtitle = computed(() => subtitle !== undefined || !!slots.subtitle)
</script>

<template>
  <li
    :class="
      clickable ? 'py-1 first:pt-0 last:pb-0' : 'py-3 first:pt-0 last:pb-0'
    "
  >
    <component
      :is="asButton ? 'button' : 'div'"
      :type="asButton ? 'button' : undefined"
      class="flex items-center gap-3.5 text-left"
      :class="[
        clickable ? 'rounded-lg px-2 py-2 -mx-2 w-[calc(100%+1rem)]' : 'w-full',
        clickable &&
          !loading &&
          'hover:bg-mm-inset-hover/60 transition-[background-color] outline-none focus-visible:ring-2 focus-visible:ring-primary cursor-pointer',
        stretched &&
          'relative has-[[data-open]:focus-visible]:ring-2 has-[[data-open]:focus-visible]:ring-primary',
      ]"
      @click="asButton && emit('click')"
    >
      <button
        v-if="stretched && !loading"
        type="button"
        data-open
        class="absolute inset-0 rounded-lg outline-none cursor-pointer"
        :aria-label="title"
        @click="emit('click')"
      />
      <template v-if="loading">
        <UiSkeleton
          v-if="hasIcon"
          class="size-9 shrink-0"
          :class="round ? 'rounded-full' : 'rounded-lg'"
        />
        <div class="flex-1 min-w-0">
          <UiSkeletonText :class="titleClass" width="w-2/5" />
          <UiSkeletonText
            v-if="hasSubtitle"
            class="text-caption"
            width="w-1/4"
          />
        </div>
        <UiSkeleton v-if="slots.trailing" class="h-4 w-20 shrink-0" />
      </template>

      <template v-else>
        <span
          v-if="hasIcon"
          class="size-9 flex items-center justify-center shrink-0"
          :class="[iconClass, round ? 'rounded-full' : 'rounded-lg']"
        >
          <slot name="icon">
            <UIcon v-if="icon" :name="icon" class="size-4" />
          </slot>
          <span v-if="iconLabel" class="sr-only">{{ iconLabel }}</span>
        </span>
        <div class="min-w-0 flex-1">
          <p class="truncate" :class="titleClass">{{ title }}</p>
          <slot name="subtitle">
            <p v-if="subtitle" class="text-caption text-muted truncate">
              {{ subtitle }}
            </p>
          </slot>
        </div>
        <div v-if="slots.trailing" class="shrink-0 flex items-center gap-1">
          <slot name="trailing" />
        </div>
        <div
          v-if="slots.actions"
          class="relative shrink-0 flex items-center gap-1"
        >
          <slot name="actions" />
        </div>
      </template>
    </component>
  </li>
</template>
