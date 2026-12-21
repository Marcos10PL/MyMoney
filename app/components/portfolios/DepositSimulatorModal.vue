<script setup lang="ts">
import type { TableColumn } from '@nuxt/ui'

const { portfolio } = defineProps<{ portfolio: Portfolio | null }>()
const open = defineModel<boolean>('open', { default: false })

// on: the deposit is split by the targets; off: each amount typed by hand
const autoSplit = ref(true)
const depositAmount = ref<number | null>(null)
const manualAmounts = reactive(new Map<string, number>())

watch(autoSplit, () => {
  depositAmount.value = null
  manualAmounts.clear()
})

watch(depositAmount, (val) => {
  if (!autoSplit.value) return
  const total = val ?? 0
  const lockedSum = sumBy([...manualAmounts.values()], (v) => v)
  if (lockedSum <= total) return
  for (const [id, v] of manualAmounts)
    manualAmounts.set(id, (v * total) / lockedSum)
})

const rows = computed(() => portfolio?.sections ?? [])

const suggested = computed(() =>
  splitDeposit(
    rows.value,
    portfolio?.totalValue ?? 0,
    depositAmount.value ?? 0,
    manualAmounts
  )
)

const rowAmount = (id: string) =>
  (autoSplit.value ? suggested.value : manualAmounts).get(id) ?? 0

const totalOut = computed(() => sumBy(rows.value, (e) => rowAmount(e.id)))

const newTotal = computed(
  () =>
    (portfolio?.totalValue ?? 0) +
    (autoSplit.value ? (depositAmount.value ?? 0) : totalOut.value)
)

const rowAfter = (entry: PortfolioSection) => {
  const newValue = entry.value + rowAmount(entry.id)
  const newPercent = percentOf(newValue, newTotal.value) ?? 0
  const target = entry.targetPercent
  const maxDev = entry.maxDeviation
  const deviation = target != null ? newPercent - target : null
  const isDrifting =
    deviation != null && maxDev != null && Math.abs(deviation) > maxDev
  return { newValue, newPercent, deviation, isDrifting }
}
const tableRows = computed(() =>
  rows.value.map((section) => ({ ...section, after: rowAfter(section) }))
)

const onDepositEdit = (val: number | null) => {
  if (autoSplit.value) depositAmount.value = val
}

const onAmountEdit = (id: string, val: number | null) => {
  if (val == null) {
    manualAmounts.delete(id)
    return
  }
  if (!autoSplit.value) {
    manualAmounts.set(id, val)
    return
  }

  // a locked amount fits in the deposit
  const total = depositAmount.value ?? 0
  const clamped = Math.min(Math.max(0, val), total)
  const others = [...manualAmounts].filter(([key]) => key !== id)
  const othersSum = sumBy(others, ([, v]) => v)
  const overflow = othersSum + clamped - total
  if (overflow > 0 && othersSum > 0) {
    const factor = Math.max(0, (othersSum - overflow) / othersSum)
    for (const [key, v] of others) manualAmounts.set(key, v * factor)
  }
  manualAmounts.set(id, clamped)
}

const amountFormat: Intl.NumberFormatOptions = {
  style: 'currency',
  currency: DEFAULT_CURRENCY,
  maximumFractionDigits: 0,
}

const columns: TableColumn<(typeof tableRows.value)[number]>[] = [
  { id: 'name', header: 'Pozycja' },
  { id: 'value', header: 'Obecnie' },
  { id: 'deposit', header: 'Wpłata' },
  { id: 'after', header: 'Po wpłacie' },
  { id: 'deviation', header: 'Odchylenie' },
]
</script>

<template>
  <UModal
    v-model:open="open"
    title="Symulator wpłaty"
    :description="portfolio?.name ?? ''"
    :ui="{ content: 'max-w-205' }"
  >
    <template #body>
      <div
        v-if="!portfolio || rows.length === 0"
        class="text-center text-muted py-4"
      >
        Brak pozycji w portfelu
      </div>
      <div v-else class="space-y-4">
        <div class="flex flex-col md:flex-row items-center gap-2">
          <div class="flex items-center gap-2 w-full">
            <UiInputNumber
              :model-value="autoSplit ? depositAmount : totalOut"
              name="depositAmount"
              :disabled="!autoSplit"
              :required="false"
              :min="0"
              :format-options="amountFormat"
              placeholder="0,00"
              class="flex-1"
              @update:model-value="(val) => onDepositEdit(val ?? null)"
            />

            <UiIconButton
              icon="i-lucide-rotate-ccw"
              label="Przywróć sugerowany podział"
              variant="outline"
              color="neutral"
              class="shrink-0"
              :disabled="manualAmounts.size === 0"
              @click="manualAmounts.clear()"
            />
          </div>
          <USwitch
            v-model="autoSplit"
            label="Podział automatyczny"
            class="mx-1 shrink-0 ml-auto mt-1 md:mt-0"
          />
        </div>

        <div class="-mx-4 sm:-mx-6">
          <UTable
            :data="tableRows"
            :columns="columns"
            :ui="{
              th: 'sm:first:ps-6 sm:last:pe-6',
              td: 'sm:first:ps-6 sm:last:pe-6',
            }"
          >
            <template #name-cell="{ row }">
              <div class="flex items-center gap-2 max-w-50">
                <span
                  class="size-2.5 rounded-sm shrink-0"
                  :style="{ background: sectionColor(row.index) }"
                />
                <span class="font-medium text-highlighted truncate">
                  {{ sectionName(row.original) }}
                </span>
              </div>
              <p
                v-if="row.original.targetPercent !== null"
                class="text-caption text-muted mt-1"
              >
                cel: {{ formatPercent(row.original.targetPercent) }}%
                <template v-if="row.original.maxDeviation !== null">
                  ± {{ formatPercent(row.original.maxDeviation, 0) }} p.p.
                </template>
              </p>
            </template>
            <template #value-cell="{ row }">
              <UiAmount
                :value="row.original.value"
                :options="{ includeZero: true }"
              />
            </template>
            <template #deposit-cell="{ row }">
              <div class="flex items-center gap-1">
                <UiInputNumber
                  :model-value="rowAmount(row.original.id)"
                  :name="`amount-${row.original.id}`"
                  :required="false"
                  :min="0"
                  :format-options="amountFormat"
                  class="w-44"
                  @update:model-value="
                    (val) => onAmountEdit(row.original.id, val ?? null)
                  "
                />
                <UiIconButton
                  icon="i-lucide-rotate-ccw"
                  label="Przywróć sugerowaną kwotę"
                  variant="outline"
                  color="neutral"
                  :disabled="!autoSplit || !manualAmounts.has(row.original.id)"
                  class="shrink-0 size-8 *:size-4 justify-center"
                  @click="manualAmounts.delete(row.original.id)"
                />
              </div>
            </template>
            <template #after-cell="{ row }">
              <p class="text-highlighted">
                <UiAmount
                  :value="row.original.after.newValue"
                  :options="{ includeZero: true }"
                />
              </p>
              <p class="text-caption text-muted">
                {{ formatPercent(row.original.after.newPercent) }}%
              </p>
            </template>
            <template #deviation-cell="{ row }">
              <UBadge
                v-if="row.original.after.deviation != null"
                variant="soft"
                :color="row.original.after.isDrifting ? 'warning' : 'neutral'"
                class="tabular-nums"
              >
                {{
                  formatSignedPercent(row.original.after.deviation, 1, ' p.p.')
                }}
              </UBadge>
              <span v-else class="text-muted">—</span>
            </template>
          </UTable>
        </div>
      </div>
    </template>
  </UModal>
</template>
