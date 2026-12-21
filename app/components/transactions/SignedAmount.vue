<script setup lang="ts">
const { type, amount } = defineProps<{
  type: AppTransactionType
  amount: string | number
}>()
const uiStore = useUiStore()
</script>

<template>
  <span
    class="tabular-nums whitespace-nowrap"
    :class="TRANSACTION_TYPE_VISUALS[type].amount"
  >
    <template v-if="!uiStore.hideAmounts">{{
      TRANSACTION_TYPE_VISUALS[type].sign
    }}</template>
    <UiAmount
      :value="Number(amount)"
      :options="{ signed: TRANSACTION_TYPE_VISUALS[type].signed }"
    />
  </span>
</template>
