<script setup lang="ts">
type Props = (
  | { createButton: true; createLabel: string }
  | { createButton?: false; createLabel?: never }
) & {
  title?: string
  wideCenter?: boolean
}

const { title, wideCenter } = defineProps<Props>()
const emit = defineEmits<{ create: [] }>()
const slots = useSlots()

const { items: breadcrumbs } = useBreadcrumbs(() => title)

const rowClass = computed(() =>
  wideCenter
    ? '@5xl/main:grid @5xl/main:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @5xl/main:items-center'
    : [
        '@xl/main:flex-row @xl/main:items-center @xl/main:justify-between',
        slots.center &&
          '@3xl/main:grid @3xl/main:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] @3xl/main:justify-normal',
      ]
)
const actionsClass = computed(() =>
  wideCenter
    ? '@5xl/main:flex-row @5xl/main:items-center @5xl/main:w-auto @5xl/main:justify-self-end @max-5xl/main:has-[>[data-wide-only]:only-child]:hidden'
    : '@xl/main:flex-row @xl/main:items-center @xl/main:w-auto @3xl/main:justify-self-end @max-xl/main:has-[>[data-wide-only]:only-child]:hidden'
)
</script>

<template>
  <div
    class="mb-4 flex flex-col gap-3 pb-4 border-b border-default"
    :class="rowClass"
  >
    <AppBreadcrumb v-if="breadcrumbs.length" :items="breadcrumbs" />
    <h1 v-if="title" class="sr-only">{{ title }}</h1>

    <slot name="center" />

    <div
      class="flex flex-col-reverse gap-2 w-full empty:hidden"
      :class="actionsClass"
    >
      <slot />
      <UButton
        v-if="createButton"
        :label="createLabel"
        size="lg"
        class="cursor-pointer justify-center"
        icon="i-lucide-plus"
        @click="emit('create')"
      />
    </div>
  </div>
</template>
