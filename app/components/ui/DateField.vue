<script setup lang="ts">
import { type CalendarDate, parseDate, today } from '@internationalized/date'

const { quick = false, withMax = true } = defineProps<{
  name: string
  label: string
  hint?: string
  required?: boolean
  quick?: boolean
  disabled?: boolean
  clearable?: boolean
  withMax?: boolean
}>()

const model = defineModel<string | null | undefined>()

const date = computed<CalendarDate | undefined>({
  get: () => (model.value ? parseDate(model.value) : undefined),
  set: (d) => {
    model.value = d ? d.toString() : ''
  },
})

const todayDate = today(APP_TIMEZONE)
const QUICK_DATES = [
  { label: 'Dziś', value: todayDate },
  { label: 'Wczoraj', value: todayDate.subtract({ days: 1 }) },
]
</script>

<template>
  <UFormField :name :label :hint :required>
    <template v-if="quick" #hint>
      <span class="flex gap-1 -my-1">
        <UButton
          v-for="q in QUICK_DATES"
          :key="q.label"
          :label="q.label"
          size="xs"
          :color="date?.compare(q.value) === 0 ? 'primary' : 'neutral'"
          variant="soft"
          :disabled
          :aria-pressed="date?.compare(q.value) === 0"
          @click="date = q.value"
        />
      </span>
    </template>
    <UiInputDate
      v-model="date"
      :with-max="withMax"
      :clearable
      :disabled
      class="w-full"
    />
  </UFormField>
</template>
