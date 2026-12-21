<script setup lang="ts">
const { amountClass } = defineProps<{
  label: string
  hint?: string
  disabled?: boolean
  amountClass?: string
}>()

const model = defineModel<number | undefined>()
</script>

<template>
  <UFormField name="amount" :label :hint required>
    <div class="relative">
      <UInputNumber
        v-model="model"
        :min="0.01"
        :max="VALIDATION.TRANSACTION_AMOUNT_MAX"
        :increment="false"
        :decrement="false"
        :step-snapping="false"
        placeholder="0,00"
        size="xl"
        autofocus
        locale="pl-PL"
        :disabled
        class="w-full"
        :ui="{
          base: [
            'h-12 ps-4 pe-12 text-left text-xl font-bold tabular-nums',
            amountClass,
          ],
        }"
        :format-options="{ minimumFractionDigits: 2, maximumFractionDigits: 2 }"
      />
      <span
        class="pointer-events-none absolute inset-y-0 inset-e-4 flex items-center text-muted"
      >
        zł
      </span>
    </div>
  </UFormField>
</template>
