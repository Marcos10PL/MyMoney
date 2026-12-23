<script setup lang="ts" generic="T extends string">
export type Tile<V extends string> = {
  value: V
  label: string
  icon: string
  box?: string
  boxStyle?: Record<string, string>
}

const {
  items,
  multiple = false,
  disabled = false,
  tileClass,
} = defineProps<{
  items: Tile<T>[]
  multiple?: boolean
  disabled?: boolean
  tileClass?: (index: number) => unknown
}>()

const model = defineModel<T | T[]>()
const { aria: field, changed } = useCustomField()

const isPicked = (value: T) =>
  multiple
    ? ((model.value as T[] | undefined) ?? []).includes(value)
    : model.value === value

const pick = (value: T) => {
  model.value = multiple
    ? toggleItem((model.value as T[] | undefined) ?? [], value)
    : value
  changed()
}
</script>

<template>
  <div
    class="grid gap-2"
    role="group"
    :aria-labelledby="field.labelId"
    v-bind="field.attrs"
  >
    <button
      v-for="(item, index) in items"
      :key="item.value"
      type="button"
      :disabled="disabled"
      :aria-pressed="isPicked(item.value)"
      class="flex items-center gap-2 sm:gap-2.5 rounded-lg px-2 sm:px-2.5 py-2 text-left text-sm border transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:cursor-not-allowed"
      :class="[
        tileClass?.(index),
        isPicked(item.value)
          ? 'border-primary bg-primary/10 text-highlighted font-medium ring-1 ring-primary'
          : 'border-accented bg-muted text-default',
        disabled && !isPicked(item.value) && 'opacity-50',
        !disabled &&
          !isPicked(item.value) &&
          'hover:border-primary/50 hover:bg-primary/5',
        !disabled && 'cursor-pointer',
      ]"
      @click="pick(item.value)"
    >
      <span
        class="size-7 rounded-md flex items-center justify-center shrink-0"
        :class="item.box ?? (item.boxStyle ? '' : 'bg-elevated text-toned')"
        :style="item.boxStyle"
      >
        <UIcon :name="item.icon" class="size-3.5" />
      </span>
      <span class="min-w-0 leading-tight">{{ item.label }}</span>
    </button>
  </div>
</template>
