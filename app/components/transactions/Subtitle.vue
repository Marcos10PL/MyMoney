<script setup lang="ts">
const { transaction: t, suffix } = defineProps<{
  transaction: Transaction
  suffix?: string
}>()

const isTransfer = computed(
  () => t.type === TRANSACTION_TYPES.TRANSFER && !!t.toAccount
)
const context = computed(() =>
  isTransfer.value
    ? null
    : (t.category?.name ?? t.asset?.name ?? t.counterparty)
)
</script>

<template>
  <p class="text-caption text-muted truncate">
    <template v-if="isTransfer">
      <TransactionsSubtitleAccount :account="t.account" />
      →
      <TransactionsSubtitleAccount :account="t.toAccount!" />
    </template>
    <template v-else>
      <template v-if="context">
        <span
          class="font-medium"
          :class="TRANSACTION_TYPE_VISUALS[t.type].text"
          >{{ context }}</span
        >
        ·
      </template>
      <TransactionsSubtitleAccount :account="t.account" />
    </template>
    <template v-if="suffix"> · {{ suffix }}</template>
  </p>
</template>
