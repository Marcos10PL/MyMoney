<script setup lang="ts">
const {
  types,
  multiple = false,
  disabled = false,
  wide = false,
} = defineProps<{
  types: AppTransactionType[]
  multiple?: boolean
  disabled?: boolean
  wide?: boolean
}>()

const model = defineModel<AppTransactionType | AppTransactionType[]>()

const items = computed(() =>
  types.map((value) => ({
    value,
    label: TRANSACTION_TYPES_LABELS[value],
    icon: TRANSACTION_TYPE_VISUALS[value].icon,
    box: TRANSACTION_TYPE_VISUALS[value].box,
  }))
)

const tileClass = (index: number) => [
  index === 2 && 'col-span-2',
  index < 3 ? 'sm:col-span-2' : 'sm:col-span-3',
  wide && (index < 3 ? 'lg:col-span-4' : 'lg:col-span-3'),
]
</script>

<template>
  <UiTiles
    v-model="model"
    :items="items"
    :multiple="multiple"
    :disabled="disabled"
    :tile-class="tileClass"
    class="grid-cols-2 sm:grid-cols-6"
    :class="wide && 'lg:grid-cols-12'"
  />
</template>
