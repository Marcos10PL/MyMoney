<script setup lang="ts">
// null: a trade from outside the app
defineProps<{ account: TransactionAccount | null }>()
</script>

<template>
  <span v-if="account">
    {{ account.name }}
    <span v-if="account.bankName" class="text-dimmed">
      ({{ account.bankName }})
    </span>
  </span>
  <span v-else>{{ OUTSIDE_APP_LABEL }}</span>
</template>
