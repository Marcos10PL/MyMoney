<script setup lang="ts">
import type { PeriodPreset } from '~/components/ui/PresetList.vue'
import {
  type CalendarDate,
  endOfMonth,
  endOfYear,
  parseDate,
  startOfMonth,
  startOfWeek,
  startOfYear,
  today,
} from '@internationalized/date'

const model = defineModel<Period>({ required: true })

const now = today(APP_TIMEZONE)
const minDate = parseDate(MIN_DATE)

// ranges never reach past today: there are no future transactions to show
const upToToday = (d: CalendarDate) => (d.compare(now) > 0 ? now : d)

const monthRange = (d: CalendarDate): Period => ({
  from: startOfMonth(d).toString(),
  to: upToToday(endOfMonth(d)).toString(),
})

const lastDays = (days: number): Period => ({
  from: now.subtract({ days: days - 1 }).toString(),
  to: now.toString(),
})

const day = (d: CalendarDate): Period => ({
  from: d.toString(),
  to: d.toString(),
})

const weekRange = (d: CalendarDate): Period => {
  const start = startOfWeek(d, 'pl-PL')
  return {
    from: start.toString(),
    to: upToToday(start.add({ days: 6 })).toString(),
  }
}

const lastMonths = (months: number): Period => ({
  from: now.subtract({ months }).add({ days: 1 }).toString(),
  to: now.toString(),
})

const yearRange = (d: CalendarDate): Period => ({
  from: startOfYear(d).toString(),
  to: upToToday(endOfYear(d)).toString(),
})

const presets: PeriodPreset[] = [
  { key: 'today', label: 'Dzisiaj', group: 0, range: () => day(now) },
  {
    key: 'yesterday',
    label: 'Wczoraj',
    group: 0,
    range: () => day(now.subtract({ days: 1 })),
  },
  { key: 'week', label: 'Ten tydzień', group: 1, range: () => weekRange(now) },
  {
    key: 'prevWeek',
    label: 'Poprzedni tydzień',
    group: 1,
    range: () => weekRange(now.subtract({ weeks: 1 })),
  },
  { key: '7d', label: 'Ostatnie 7 dni', group: 1, range: () => lastDays(7) },
  {
    key: 'month',
    label: 'Ten miesiąc',
    group: 2,
    range: () => monthRange(now),
  },
  {
    key: 'prev',
    label: 'Poprzedni miesiąc',
    group: 2,
    range: () => monthRange(now.subtract({ months: 1 })),
  },
  { key: '30d', label: 'Ostatnie 30 dni', group: 2, range: () => lastDays(30) },
  {
    key: '3m',
    label: 'Ostatnie 3 miesiące',
    group: 2,
    range: () => lastMonths(3),
  },
  { key: 'year', label: 'Ten rok', group: 4, range: () => yearRange(now) },
  {
    key: 'prevYear',
    label: 'Poprzedni rok',
    group: 4,
    range: () => yearRange(now.subtract({ years: 1 })),
  },
  { key: 'all', label: 'Wszystko', group: 5, range: () => ({}) },
]

const activePreset = computed(
  () => presets.find((p) => samePeriod(p.range(), model.value))?.key
)

const from = computed(() =>
  model.value.from ? parseDate(model.value.from) : undefined
)
const to = computed(() =>
  model.value.to ? parseDate(model.value.to) : undefined
)

const isMonth = computed(
  () =>
    !!from.value &&
    !!to.value &&
    samePeriod(monthRange(from.value), model.value)
)

// no stepping into months that haven't started yet
const canGoNext = computed(() => !isMonth.value || to.value!.compare(now) < 0)

const shiftMonth = (months: number) => {
  model.value = monthRange(startOfMonth(from.value ?? now).add({ months }))
}

const fmt = (d: CalendarDate, opts: Intl.DateTimeFormatOptions) =>
  d.toDate(APP_TIMEZONE).toLocaleDateString('pl-PL', {
    timeZone: APP_TIMEZONE,
    ...opts,
  })

const label = computed(() => {
  if (!from.value && !to.value) return 'Cała historia'
  if (isMonth.value) {
    const text = fmt(from.value!, { month: 'long', year: 'numeric' })
    return text.charAt(0).toUpperCase() + text.slice(1)
  }
  const preset = presets.find((p) => p.key === activePreset.value)
  if (preset) return preset.label
  const sameYear = from.value && to.value && from.value.year === to.value.year
  const left = from.value
    ? fmt(from.value, {
        day: 'numeric',
        month: 'short',
        ...(sameYear ? {} : { year: 'numeric' }),
      })
    : '…'
  const right = to.value
    ? fmt(to.value, { day: 'numeric', month: 'short', year: 'numeric' })
    : '…'
  return `${left} – ${right}`
})

const open = ref(false)
const twoMonths = ref(true)

const draft = shallowRef<{
  start: CalendarDate | undefined
  end: CalendarDate | undefined
}>({ start: undefined, end: undefined })

const view = shallowRef<CalendarDate>(now)

const showMonth = (start: CalendarDate | undefined) => {
  view.value = start ?? (twoMonths.value ? now.subtract({ months: 1 }) : now)
}

watch(open, (isOpen) => {
  if (!isOpen) return
  twoMonths.value = window.matchMedia('(min-width: 48rem)').matches
  draft.value = { start: from.value, end: to.value }
  showMonth(from.value)
})

const inRange = (d: CalendarDate) =>
  d.compare(minDate) >= 0 && d.compare(now) <= 0

const startInput = shallowRef<CalendarDate | undefined>()
const endInput = shallowRef<CalendarDate | undefined>()

watch(
  draft,
  (d) => {
    startInput.value = d.start
    endInput.value = d.end
  },
  { immediate: true }
)

const same = (a?: CalendarDate, b?: CalendarDate) =>
  a === b || (!!a && !!b && a.compare(b) === 0)

watch(startInput, (start) => {
  if (same(start, draft.value.start) || (start && !inRange(start))) return
  draft.value = { ...draft.value, start }
  if (start) showMonth(start)
})
watch(endInput, (end) => {
  if (same(end, draft.value.end) || (end && !inRange(end))) return
  draft.value = { ...draft.value, end }
})

const inputsValid = computed(
  () =>
    (!startInput.value || inRange(startInput.value)) &&
    (!endInput.value || inRange(endInput.value))
)

const draftPeriod = computed<Period>(() => ({
  from: draft.value.start?.toString(),
  to: draft.value.end?.toString(),
}))

// both empty = whole history
const draftValid = computed(() => {
  if (!inputsValid.value) return false
  const { start, end } = draft.value
  if (!start && !end) return true
  return (
    !!start &&
    !!end &&
    inRange(start) &&
    inRange(end) &&
    start.compare(end) <= 0
  )
})

const draftPreset = computed(
  () => presets.find((p) => samePeriod(p.range(), draftPeriod.value))?.key
)

const pickPreset = (range: Period) => {
  const start = range.from ? parseDate(range.from) : undefined
  const end = range.to ? parseDate(range.to) : undefined
  draft.value = { start, end }
  showMonth(start)
}

const applyDraft = () => {
  if (!draftValid.value) return
  model.value = draftPeriod.value
  open.value = false
}
</script>

<template>
  <div class="flex items-stretch w-full sm:w-auto" :class="FRAME">
    <UiIconButton
      icon="i-lucide-chevron-left"
      label="Poprzedni miesiąc"
      color="neutral"
      variant="ghost"
      class="p-2 max-sm:p-3"
      :class="FRAME_GAP"
      @click="shiftMonth(-1)"
    />
    <UPopover v-model:open="open" :content="{ align: 'center', sideOffset: 8 }">
      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-calendar"
        class="flex-1 sm:flex-none sm:min-w-48 justify-center font-semibold py-2 max-sm:py-3"
        :class="FRAME_GAP"
        :label="label"
        :aria-label="`Okres: ${label}`"
      />

      <template #content>
        <div class="flex flex-col md:flex-row">
          <UiPresetList
            :presets="presets"
            :active="draftPreset"
            class="md:w-52"
            @pick="pickPreset"
          />

          <div class="p-3 flex flex-col gap-3">
            <UCalendar
              v-model="draft"
              v-model:placeholder="view"
              range
              locale="pl-PL"
              :min-value="minDate"
              :max-value="now"
              :number-of-months="twoMonths ? 2 : 1"
            />

            <div class="flex items-end gap-2">
              <UFormField label="Od" class="flex-1">
                <UInputDate
                  v-model="startInput"
                  locale="pl-PL"
                  :min-value="minDate"
                  :max-value="now"
                  class="w-full"
                />
              </UFormField>
              <UFormField label="Do" class="flex-1">
                <UInputDate
                  v-model="endInput"
                  locale="pl-PL"
                  :min-value="minDate"
                  :max-value="now"
                  class="w-full"
                />
              </UFormField>
            </div>

            <div class="flex justify-end gap-2">
              <UButton
                label="Anuluj"
                color="neutral"
                variant="ghost"
                @click="open = false"
              />
              <UButton
                label="Zastosuj"
                :disabled="!draftValid"
                @click="applyDraft"
              />
            </div>
          </div>
        </div>
      </template>
    </UPopover>
    <UiIconButton
      icon="i-lucide-chevron-right"
      label="Następny miesiąc"
      color="neutral"
      variant="ghost"
      class="p-2 max-sm:p-3"
      :class="FRAME_GAP"
      :disabled="!canGoNext"
      @click="shiftMonth(1)"
    />
  </div>
</template>
