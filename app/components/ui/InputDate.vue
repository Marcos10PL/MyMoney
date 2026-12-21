<script setup lang="ts">
import { type CalendarDate, parseDate, today } from '@internationalized/date'

const { withMax = true, clearable = false } = defineProps<{
  withMax?: boolean
  clearable?: boolean
}>()

const maxValue = today(APP_TIMEZONE)
const minValue = parseDate(MIN_DATE)

const model = defineModel<CalendarDate | undefined>()

defineOptions({ inheritAttrs: false })

const label = computed(() =>
  model.value ? formatDate(model.value.toString()) : 'Wybierz datę...'
)
</script>

<template>
  <UPopover>
    <UButton
      color="neutral"
      variant="outline"
      icon="i-lucide-calendar"
      size="lg"
      :class="model === undefined ? 'text-muted' : ''"
      :label="label"
      v-bind="$attrs"
    >
      <template v-if="clearable && model" #trailing>
        <UIcon
          name="i-lucide-x"
          class="size-4 shrink-0 opacity-60 hover:opacity-100 ml-auto"
          @click.stop="model = undefined"
        />
      </template>
    </UButton>
    <template #content>
      <UCalendar
        v-model="model"
        class="p-2"
        :min-value="minValue"
        :max-value="withMax ? maxValue : undefined"
        :default-placeholder="maxValue"
        locale="pl-PL"
      />
    </template>
  </UPopover>
</template>
