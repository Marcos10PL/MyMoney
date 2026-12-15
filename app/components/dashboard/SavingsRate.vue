<script setup lang="ts">
const {
  income = 0,
  expense = 0,
  loading = false,
} = defineProps<{
  income?: number
  expense?: number
  loading?: boolean
}>()

const rate = computed(() =>
  income > 0 ? ((income - expense) / income) * 100 : 0
)
const kept = computed(() => Math.min(Math.max(Math.round(rate.value), 0), 100))
const spent = computed(() => 100 - kept.value)
const overspent = computed(() => rate.value < 0 || (income <= 0 && expense > 0))
const empty = computed(() => !income && !expense)
const { addTransaction } = useModals()
</script>

<template>
  <DashboardPanel title="Stopa oszczędności">
    <USkeleton v-if="loading" class="flex-1 min-h-25.5 rounded-xl" />
    <DashboardAddTile
      v-else-if="empty"
      label="Dodaj pierwszą transakcję"
      class="flex-1 min-h-25.5"
      @click="addTransaction"
    />
    <div
      v-else
      class="flex-1 rounded-xl mm-inset p-3 flex flex-col justify-between gap-3"
    >
      <div class="flex items-center gap-1.5 min-w-0">
        <p class="font-semibold text-highlighted leading-6 truncate min-w-0">
          Z każdej złotówki zostaje
        </p>
        <p
          class="font-bold tabular-nums whitespace-nowrap shrink-0"
          :class="overspent ? 'text-mm-loss' : 'text-mm-gain'"
        >
          {{ kept }} gr
        </p>
      </div>

      <div class="flex h-3 gap-1">
        <div
          v-if="kept > 0"
          class="h-full rounded-full bg-mm-gain transition-[flex-grow] duration-500"
          :style="{ flexGrow: kept }"
        />
        <div
          v-if="spent > 0"
          class="h-full rounded-full transition-[flex-grow] duration-500"
          :class="overspent ? 'bg-mm-loss/70' : 'bg-mm-bar-expense'"
          :style="{ flexGrow: spent }"
        />
      </div>

      <div class="flex items-center justify-between gap-3 text-caption">
        <template v-if="!overspent">
          <span class="flex items-center gap-1.5 text-muted whitespace-nowrap">
            <span class="size-2 rounded-full bg-mm-gain" />
            <span class="text-highlighted font-semibold tabular-nums"
              >{{ kept }}%</span
            >
            zostaje
          </span>
          <span class="flex items-center gap-1.5 text-muted whitespace-nowrap">
            wydajesz
            <span class="text-highlighted font-semibold tabular-nums"
              >{{ spent }}%</span
            >
            <span class="size-2 rounded-full bg-mm-bar-expense" />
          </span>
        </template>
        <span v-else class="text-mm-loss">Wydajesz więcej, niż zarabiasz</span>
      </div>
    </div>
  </DashboardPanel>
</template>
