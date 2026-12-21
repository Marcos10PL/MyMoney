<script setup lang="ts">
import { formFieldInjectionKey } from '@nuxt/ui/composables/useFormField'

type ChipGroup = {
  label?: string
  items: { value: string; label: string; hint?: string }[]
}

const {
  groups,
  multiple = false,
  emptyText = 'Brak wyników',
  listClass = 'max-h-72',
  disabled = false,
  collapsible = false,
  loading = false,
} = defineProps<{
  groups: ChipGroup[]
  multiple?: boolean
  emptyText?: string
  searchPlaceholder?: string
  listClass?: string
  disabled?: boolean
  collapsible?: boolean
  loading?: boolean
}>()

const model = defineModel<string | string[] | undefined>()

const search = ref('')

const formField = inject(formFieldInjectionKey, undefined)
const hasError = computed(() => !!formField?.value.error)
const field = useFieldAria()
provide(formFieldInjectionKey, undefined)

const itemCount = computed(() => sumBy(groups, (g) => g.items.length))
const searchable = computed(() => itemCount.value > SEARCH_FROM)
const showSkeleton = computed(() => loading && !itemCount.value)
const SKELETON_WIDTHS = [
  'w-24',
  'w-32',
  'w-20',
  'w-28',
  'w-36',
  'w-24',
  'w-28',
  'w-20',
  'w-32',
  'w-24',
  'w-36',
  'w-28',
]

// the search matches hints and groups too
const visibleGroups = computed(() => {
  const q = search.value.trim().toLowerCase()
  if (!q) return withPinnedFirst(groups).filter((g) => g.items.length)
  return groups
    .map((g) =>
      g.label?.toLowerCase().includes(q)
        ? g
        : {
            ...g,
            items: g.items.filter(
              (i) =>
                i.label.toLowerCase().includes(q) ||
                i.hint?.toLowerCase().includes(q)
            ),
          }
    )
    .filter((g) => g.items.length)
})

// a single pick keeps only the newest value of the group's list
const picked = computed<string[]>({
  get: () =>
    multiple
      ? ((model.value as string[] | undefined) ?? [])
      : model.value
        ? [model.value as string]
        : [],
  set: (values) => {
    if (multiple) model.value = values
    else model.value = values.find((v) => v !== model.value)
  },
})

const expanded = ref(false)
const searching = computed(() => !!search.value.trim())
const collapsed = computed(
  () => collapsible && !expanded.value && !searching.value
)

// the pick moves to the front on load or fold only
const pinned = ref<string[]>([])
const pin = () => {
  pinned.value = [...picked.value]
}
watch(
  () => groups.some((g) => g.items.length),
  (loaded) => loaded && pin(),
  { immediate: true }
)
watch(expanded, (isOpen) => !isOpen && pin())

function withPinnedFirst(list: ChipGroup[]) {
  if (!collapsible || !pinned.value.length) return list
  const rank = (v: string) => (pinned.value.includes(v) ? 0 : 1)
  return list.map((g) => ({
    ...g,
    items: [...g.items].sort((a, b) => rank(a.value) - rank(b.value)),
  }))
}

const listRef = useTemplateRef<HTMLElement>('list')
const hiddenCount = ref(0)
const measure = () => {
  const chips = [
    ...(listRef.value?.querySelectorAll<HTMLElement>('[data-slot="item"]') ??
      []),
  ]
  const topOf = (c: HTMLElement) => c.getBoundingClientRect().top
  const top = chips[0] ? topOf(chips[0]) : 0
  const hidden = chips.filter((c) => topOf(c) > top + 2)
  hiddenCount.value = hidden.length

  chips.forEach((c) =>
    c.toggleAttribute('inert', collapsed.value && hidden.includes(c))
  )
  return hidden
}
const showAll = () => {
  const first = measure()[0]
  expanded.value = true
  nextTick(() =>
    first?.querySelector<HTMLElement>('[role="checkbox"]')?.focus()
  )
}
if (collapsible) {
  let observer: ResizeObserver | undefined
  onMounted(() => {
    measure()
    if (listRef.value) {
      observer = new ResizeObserver(measure)
      observer.observe(listRef.value)
    }
  })
  onBeforeUnmount(() => observer?.disconnect())
  watch([visibleGroups, collapsed], () => nextTick(measure), {
    flush: 'post',
  })
}

const onEnter = (event: KeyboardEvent) => {
  const target = event.target as HTMLElement
  if (target.getAttribute('role') !== 'checkbox') return
  event.preventDefault()
  target.click()
}

const cardUi = computed(() => {
  const cursor = disabled ? 'cursor-not-allowed' : 'cursor-pointer'
  return {
    fieldset: 'flex flex-wrap gap-2',
    legend: 'sr-only',
    item: `py-2 px-3 bg-muted ${cursor} has-focus-visible:ring-2 has-focus-visible:ring-primary`,
    label: cursor,
  }
})
</script>

<template>
  <div
    class="flex flex-col"
    :class="hasError && 'border-error!'"
    role="group"
    :aria-labelledby="field.labelId"
    v-bind="field.attrs"
  >
    <UInput
      v-if="searchable"
      v-model="search"
      :maxlength="VALIDATION.SEARCH_MAX_LENGTH"
      icon="i-lucide-search"
      :placeholder="searchPlaceholder"
      :aria-label="searchPlaceholder ?? 'Szukaj'"
      :disabled="disabled || showSkeleton"
      size="lg"
      class="w-full mb-3"
    />
    <template v-if="!showSkeleton && !visibleGroups.length">
      <slot v-if="!itemCount" name="empty">
        <p class="text-sm text-dimmed text-center py-2 my-auto">
          {{ emptyText }}
        </p>
      </slot>
      <p v-else class="text-sm text-dimmed text-center py-2">Brak wyników</p>
    </template>
    <div v-else class="flex items-start gap-2">
      <div
        ref="list"
        class="flex-1 min-w-0 pr-1 space-y-4"
        :class="
          collapsed
            ? 'max-h-10.5 overflow-hidden py-0.5 -my-0.5'
            : ['overflow-y-auto', listClass]
        "
        @keydown.enter="onEnter"
      >
        <div v-if="showSkeleton" class="flex flex-wrap gap-2">
          <UiSkeleton
            v-for="(width, i) in collapsible
              ? SKELETON_WIDTHS.slice(0, 6)
              : SKELETON_WIDTHS"
            :key="i"
            class="h-9.5 rounded-lg"
            :class="width"
          />
        </div>
        <div
          v-for="(group, index) in visibleGroups"
          :key="group.label ?? index"
        >
          <p
            v-if="group.label"
            class="text-caption text-dimmed mb-1.5"
            aria-hidden="true"
          >
            {{ group.label }}
          </p>
          <UCheckboxGroup
            v-model="picked"
            :items="group.items"
            :legend="group.label"
            variant="card"
            orientation="horizontal"
            indicator="hidden"
            :disabled="disabled"
            size="md"
            :ui="cardUi"
          >
            <template #label="{ item }">
              {{ item.label }}
              <span v-if="item.hint" class="font-normal text-dimmed">
                · {{ item.hint }}
              </span>
            </template>
          </UCheckboxGroup>
        </div>
      </div>
      <button
        v-if="collapsed && hiddenCount"
        type="button"
        :aria-label="`Pokaż jeszcze ${hiddenCount}`"
        class="shrink-0 h-9.5 px-3 rounded-lg border border-dashed border-accented bg-transparent text-sm font-medium text-mm-violet-light flex items-center gap-1 cursor-pointer transition-colors hover:border-primary/50 hover:bg-primary/8 outline-none focus-visible:ring-2 focus-visible:ring-primary"
        @click="showAll"
      >
        +{{ hiddenCount }}
        <UIcon name="i-lucide-chevron-down" class="size-4" />
      </button>
    </div>
  </div>
</template>
