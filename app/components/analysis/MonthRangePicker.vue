<script setup lang="ts">
import type { PeriodPreset } from '~/components/ui/PresetList.vue'
import { parseDate, startOfMonth, today } from '@internationalized/date'

const model = defineModel<Period>({ required: true })

const now = today(APP_TIMEZONE)
const thisMonth = startOfMonth(now)
const currentKey = monthKey(thisMonth)
const minKey = monthKey(MIN_DATE)

// the last n months that are over, without the running one
const lastFull = (n: number): Period => ({
  from: monthKey(thisMonth.subtract({ months: n })),
  to: monthKey(thisMonth.subtract({ months: 1 })),
})

// the running month and the n - 1 before it
const lastWith = (n: number): Period => ({
  from: monthKey(thisMonth.subtract({ months: n - 1 })),
  to: currentKey,
})

const presets: PeriodPreset[] = [
  {
    key: '3m',
    label: 'Ostatnie 3 pełne mies.',
    group: 1,
    range: () => lastFull(3),
  },
  {
    key: '6m',
    label: 'Ostatnie 6 pełnych mies.',
    group: 1,
    range: () => lastFull(6),
  },
  {
    key: '12m',
    label: 'Ostatnie 12 pełnych mies.',
    group: 1,
    range: () => lastFull(12),
  },
  {
    key: '3mNow',
    label: 'Ostatnie 3 mies. z bieżącym',
    group: 2,
    range: () => lastWith(3),
  },
  {
    key: '6mNow',
    label: 'Ostatnie 6 mies. z bieżącym',
    group: 2,
    range: () => lastWith(6),
  },
  {
    key: 'year',
    label: 'Ten rok',
    group: 3,
    range: () => ({ from: `${now.year}-01`, to: currentKey }),
  },
  {
    key: 'prevYear',
    label: 'Poprzedni rok',
    group: 3,
    range: () => ({ from: `${now.year - 1}-01`, to: `${now.year - 1}-12` }),
  },
  { key: 'all', label: 'Wszystko', group: 4, range: () => ({}) },
]

const label = computed(() => {
  const preset = presets.find((p) => samePeriod(p.range(), model.value))
  if (preset) return preset.label
  const { from, to } = model.value
  if (!from || !to) return 'Cała historia'
  if (from === to) return formatMonth(from)
  const short = (k: string) => formatMonth(k, { short: true })
  return `${short(from)} – ${short(to)}`
})

const open = ref(false)
const draft = ref<Period>({})
const year = ref(now.year)

watch(open, (isOpen) => {
  if (!isOpen) return
  draft.value = { ...model.value }
  year.value = model.value.to ? Number(model.value.to.slice(0, 4)) : now.year
})

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const keyOfMonth = (m: number) => `${year.value}-${String(m).padStart(2, '0')}`
const monthName = (m: number) =>
  parseDate(`2000-${String(m).padStart(2, '0')}-01`)
    .toDate(APP_TIMEZONE)
    .toLocaleDateString('pl-PL', { month: 'short', timeZone: APP_TIMEZONE })

const disabled = (k: string) => k < minKey || k > currentKey

// first click starts a range, the second closes it
const pick = (k: string) => {
  const { from, to } = draft.value
  if (!from || to) draft.value = { from: k, to: undefined }
  else draft.value = k < from ? { from: k, to: from } : { from, to: k }
}

const isEdge = (k: string) => k === draft.value.from || k === draft.value.to
const isInside = (k: string) =>
  !!draft.value.from &&
  !!draft.value.to &&
  k > draft.value.from &&
  k < draft.value.to

const draftValid = computed(() => {
  const { from, to } = draft.value
  return (!from && !to) || (!!from && !!to)
})

const draftPreset = computed(
  () => presets.find((p) => samePeriod(p.range(), draft.value))?.key
)

const pickPreset = (range: Period) => {
  draft.value = { ...range }
  if (range.to) year.value = Number(range.to.slice(0, 4))
}

const apply = () => {
  if (!draftValid.value) return
  model.value = { ...draft.value }
  open.value = false
}
</script>

<template>
  <div class="flex items-stretch w-full sm:w-auto" :class="FRAME">
    <UPopover v-model:open="open" :content="{ align: 'center', sideOffset: 8 }">
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-calendar"
        class="flex-1 sm:flex-none sm:min-w-56 justify-center font-semibold py-2 max-sm:py-3"
        :class="FRAME_GAP"
        :label="label"
        :aria-label="`Okres: ${label}`"
      />

      <template #content>
        <div class="flex flex-col md:flex-row">
          <UiPresetList
            :presets="presets"
            :active="draftPreset"
            class="md:w-64"
            @pick="pickPreset"
          />

          <div class="p-3 flex flex-col gap-3 md:w-72">
            <div class="flex items-center justify-between">
              <UButton
                icon="i-lucide-chevron-left"
                color="neutral"
                variant="ghost"
                size="sm"
                aria-label="Poprzedni rok"
                :disabled="year <= Number(minKey.slice(0, 4))"
                @click="year--"
              />
              <span class="text-sm font-semibold text-highlighted tabular-nums">
                {{ year }}
              </span>
              <UButton
                icon="i-lucide-chevron-right"
                color="neutral"
                variant="ghost"
                size="sm"
                aria-label="Następny rok"
                :disabled="year >= now.year"
                @click="year++"
              />
            </div>

            <div class="grid grid-cols-3 gap-1">
              <button
                v-for="m in MONTHS"
                :key="m"
                type="button"
                class="h-9 rounded-md text-sm capitalize transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                :class="
                  isEdge(keyOfMonth(m))
                    ? 'bg-primary text-inverted font-semibold'
                    : isInside(keyOfMonth(m))
                      ? 'bg-primary/15 text-highlighted'
                      : 'text-toned hover:bg-elevated hover:text-highlighted'
                "
                :disabled="disabled(keyOfMonth(m))"
                :aria-pressed="isInside(keyOfMonth(m)) || isEdge(keyOfMonth(m))"
                @click="pick(keyOfMonth(m))"
              >
                {{ monthName(m) }}
              </button>
            </div>

            <p class="text-caption text-dimmed min-h-4.5">
              <template v-if="draft.from && !draft.to">
                Wybierz miesiąc końcowy
              </template>
            </p>

            <div class="flex justify-end gap-2 mt-auto">
              <UButton
                label="Anuluj"
                color="neutral"
                variant="ghost"
                @click="open = false"
              />
              <UButton
                label="Zastosuj"
                :disabled="!draftValid"
                @click="apply"
              />
            </div>
          </div>
        </div>
      </template>
    </UPopover>
  </div>
</template>
