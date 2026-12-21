<script setup lang="ts">
const { debtors } = defineProps<{ debtors: Debtor[] }>()

const { openDebtors } = useModals()
const totalOwed = computed(() => sumBy(debtors, (d) => d.amountToPay))
</script>

<template>
  <button
    type="button"
    class="w-full flex items-center justify-between rounded-xl ring ring-warning/40 bg-warning/10 px-4 py-3 text-sm text-amber-700 dark:text-warning hover:bg-warning/15 transition-colors cursor-pointer"
    @click="openDebtors({ debtors, totalOwed })"
  >
    <span>Do odzyskania ({{ debtors.length }})</span>
    <span class="font-bold"><UiAmount :value="totalOwed" /></span>
  </button>
</template>
