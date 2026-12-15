<script setup lang="ts">
defineProps<{ debtors: Debtor[]; totalOwed: number }>()

const initials = (name: string) =>
  name
    .split(' ')
    .map((w) => w[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
</script>

<template>
  <UModal :ui="{ body: 'py-2 sm:py-2', footer: 'justify-between' }">
    <template #title>
      <span class="flex items-center gap-2">
        Dłużnicy
        <UBadge
          color="warning"
          variant="soft"
          size="sm"
          class="bg-warning/20 text-amber-700 dark:text-warning tabular-nums"
        >
          {{ debtors.length }}
        </UBadge>
      </span>
    </template>

    <template #body>
      <ul class="divide-y divide-default">
        <li
          v-for="debtor in debtors"
          :key="debtor.counterparty"
          class="flex items-center gap-3 py-3"
        >
          <span
            class="size-9 rounded-full bg-warning/15 flex items-center justify-center shrink-0 text-xs font-bold text-amber-700 dark:text-warning"
          >
            {{ initials(debtor.counterparty) }}
          </span>
          <span class="text-sm font-medium text-highlighted flex-1 min-w-0 truncate">
            {{ debtor.counterparty }}
          </span>
          <span class="text-sm font-semibold tabular-nums text-amber-700 dark:text-warning shrink-0">
            <UiAmount :value="debtor.amountToPay" />
          </span>
        </li>
      </ul>
    </template>

    <template #footer>
      <span class="mm-label">Łącznie do odzyskania</span>
      <span class="font-bold tabular-nums text-amber-700 dark:text-warning">
        <UiAmount :value="totalOwed" />
      </span>
    </template>
  </UModal>
</template>
