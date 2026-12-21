<script setup lang="ts">
import { type CalendarDate, parseDate, today } from '@internationalized/date'
import { useFormField } from '@nuxt/ui/composables/useFormField'

const { withMax = true, clearable = false } = defineProps<{
  withMax?: boolean
  clearable?: boolean
}>()

const maxValue = today(APP_TIMEZONE)
const minValue = parseDate(MIN_DATE)

const model = defineModel<CalendarDate | undefined>()

defineOptions({ inheritAttrs: false })
const attrs = useAttrs()
const rest = computed(() => {
  const { class: _, ...other } = attrs
  return other
})

const field = useFieldAria()
const id = useId()

const { emitFormChange } = useFormField()
watch(model, () => emitFormChange())

const label = computed(() =>
  model.value ? formatDate(model.value.toString()) : 'Wybierz datę...'
)
const canClear = computed(() => clearable && !!model.value)
const open = ref(false)
const hasError = computed(() => !!field.value.attrs['aria-invalid'])
</script>

<template>
  <div class="relative" :class="attrs.class">
    <UPopover v-model:open="open">
      <UButton
        :id="id"
        color="neutral"
        variant="outline"
        icon="i-lucide-calendar"
        size="lg"
        class="w-full font-normal bg-default hover:bg-primary/5 active:bg-primary/5"
        :class="[
          model === undefined
            ? 'text-dimmed hover:text-dimmed'
            : 'text-highlighted hover:text-highlighted',
          hasError
            ? 'ring-error outline-error/25 focus-visible:ring-error'
            : 'ring-mm-field-border outline-primary/25 hover:ring-primary/50 focus-visible:ring-primary',
          canClear && 'pe-9',
        ]"
        :label="label"
        :aria-labelledby="field.labelId ? `${field.labelId} ${id}` : undefined"
        v-bind="{ ...rest, ...field.attrs }"
      />
      <template #content>
        <!-- one day: picking it is the whole job -->
        <UCalendar
          v-model="model"
          class="p-2"
          :min-value="minValue"
          :max-value="withMax ? maxValue : undefined"
          :default-placeholder="maxValue"
          locale="pl-PL"
          @update:model-value="open = false"
        />
      </template>
    </UPopover>
    <UiIconButton
      v-if="canClear"
      icon="i-lucide-x"
      label="Wyczyść datę"
      color="neutral"
      variant="link"
      size="sm"
      class="absolute right-1.5 top-1/2 -translate-y-1/2 opacity-60 hover:opacity-100"
      :disabled="!!rest.disabled"
      @click="model = undefined"
    />
  </div>
</template>
