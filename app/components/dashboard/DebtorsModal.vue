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
  <UModal :ui="{ body: 'py-4 sm:py-4', footer: 'justify-between' }">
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
        <UiListRow
          v-for="debtor in debtors"
          :key="debtor.counterparty"
          :title="debtor.counterparty"
          icon-class="bg-warning/15 text-amber-700 dark:text-warning"
          round
        >
          <template #icon>
            <span class="text-xs font-bold">
              {{ initials(debtor.counterparty) }}
            </span>
          </template>
          <template #trailing>
            <span
              class="text-sm font-semibold tabular-nums text-amber-700 dark:text-warning"
            >
              <UiAmount :value="debtor.amountToPay" />
            </span>
          </template>
        </UiListRow>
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
