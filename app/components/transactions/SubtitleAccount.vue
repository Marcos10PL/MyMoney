<script setup lang="ts">
defineProps<{ account: TransactionAccount }>()
</script>

<template>
  <span>
    {{ account.name }}
    <span v-if="account.bankName" class="text-dimmed">
      ({{ account.bankName }})
    </span>
  </span>
</template>
