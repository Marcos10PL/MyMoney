<script setup lang="ts">
const { portfolio } = defineProps<{ portfolio: Portfolio | null }>()
const open = defineModel<boolean>('open', { default: false })

type Mode = 'fixed' | 'free'
const mode = ref<Mode>('fixed')
const isFixedMode = computed(() => mode.value === 'fixed')
const isFreeMode = computed(() => mode.value === 'free')

const depositAmount = ref<number | null>(null)
const manualAmounts = reactive(new Map<string, number>())

const resetState = () => {
  depositAmount.value = null
  manualAmounts.clear()
  mode.value = 'fixed'
}

watch(open, (val) => {
  if (val) resetState()
})

watch(mode, () => {
  depositAmount.value = null
  manualAmounts.clear()
})

watch(depositAmount, (val) => {
  if (!isFixedMode.value) return
  const total = val ?? 0
  let lockedSum = 0
  for (const v of manualAmounts.values()) lockedSum += v
  if (lockedSum > total) {
    const factor = lockedSum > 0 ? total / lockedSum : 0
    for (const [id, v] of manualAmounts) manualAmounts.set(id, v * factor)
  }
})

const rows = computed(() => portfolio?.assets ?? [])

const suggestedFixed = computed<Record<string, number>>(() => {
  const result: Record<string, number> = {}
  for (const e of rows.value) result[e.id] = 0

  const total = depositAmount.value ?? 0
  if (!portfolio || rows.value.length === 0) return result

  if (total <= 0) {
    for (const e of rows.value) {
      if (manualAmounts.has(e.id)) result[e.id] = manualAmounts.get(e.id)!
    }
    return result
  }

  const newTotal = portfolio.totalValue + total
  const locked = rows.value.filter((e) => manualAmounts.has(e.id))
  const free = rows.value.filter((e) => !manualAmounts.has(e.id))

  let lockedSum = 0
  for (const e of locked) {
    result[e.id] = manualAmounts.get(e.id)!
    lockedSum += manualAmounts.get(e.id)!
  }

  const remaining = Math.max(0, total - lockedSum)
  if (free.length === 0) return result

  const gaps = free.map((e) => {
    const target = e.targetPercent != null ? parseFloat(e.targetPercent) : null
    return target != null
      ? Math.max(0, (target / 100) * newTotal - e.effectiveValue)
      : 0
  })
  const totalGap = gaps.reduce((a, b) => a + b, 0)
  const valueSum = free.reduce((a, e) => a + e.effectiveValue, 0)

  if (totalGap > 0 && totalGap <= remaining) {
    const leftover = remaining - totalGap
    free.forEach((e, i) => {
      const extra =
        valueSum > 0
          ? (e.effectiveValue / valueSum) * leftover
          : leftover / free.length
      result[e.id] = gaps[i]! + extra
    })
  } else if (totalGap > 0) {
    free.forEach((e, i) => {
      result[e.id] = (gaps[i]! / totalGap) * remaining
    })
  } else {
    free.forEach((e) => {
      result[e.id] =
        valueSum > 0
          ? (e.effectiveValue / valueSum) * remaining
          : remaining / free.length
    })
  }

  return result
})

const rowAmount = (id: string) =>
  isFreeMode.value
    ? (manualAmounts.get(id) ?? 0)
    : (suggestedFixed.value[id] ?? 0)

const totalOut = computed(() =>
  rows.value.reduce((sum, e) => sum + rowAmount(e.id), 0)
)

const effectiveDeposit = computed(() =>
  isFreeMode.value ? totalOut.value : (depositAmount.value ?? 0)
)

const newTotal = computed(
  () => (portfolio?.totalValue ?? 0) + effectiveDeposit.value
)

const rowAfter = (entry: PortfolioAssetEntry) => {
  const add = rowAmount(entry.id)
  const newValue = entry.effectiveValue + add
  const newPercent = newTotal.value > 0 ? (newValue / newTotal.value) * 100 : 0
  const target =
    entry.targetPercent != null ? parseFloat(entry.targetPercent) : null
  const maxDev =
    entry.maxDeviation != null ? parseFloat(entry.maxDeviation) : null
  const deviation = target != null ? newPercent - target : null
  const isDrifting =
    deviation != null && maxDev != null && Math.abs(deviation) > maxDev
  return { newValue, newPercent, deviation, isDrifting }
}

const onDepositEdit = (val: number | null) => {
  if (isFixedMode.value) depositAmount.value = val
}

const onAmountEdit = (id: string, val: number | null) => {
  if (isFreeMode.value) {
    if (val == null) manualAmounts.delete(id)
    else manualAmounts.set(id, val)
    return
  }

  if (val == null) {
    manualAmounts.delete(id)
    return
  }

  const total = depositAmount.value ?? 0
  const clamped = Math.min(Math.max(0, val), total)

  let otherLockedSum = 0
  const others: [string, number][] = []
  for (const [key, v] of manualAmounts) {
    if (key === id) continue
    otherLockedSum += v
    others.push([key, v])
  }

  const overflow = otherLockedSum + clamped - total
  if (overflow > 0 && otherLockedSum > 0) {
    const factor = Math.max(0, (otherLockedSum - overflow) / otherLockedSum)
    for (const [key, v] of others) manualAmounts.set(key, v * factor)
  }

  manualAmounts.set(id, clamped)
}

const unlock = (id: string) => {
  manualAmounts.delete(id)
}

const resetOverrides = () => {
  manualAmounts.clear()
}

const autoSplit = computed<boolean>({
  get: () => isFixedMode.value,
  set: (val) => {
    mode.value = val ? 'fixed' : 'free'
  },
})

const amountFormat: Intl.NumberFormatOptions = {
  style: 'currency',
  currency: 'PLN',
  maximumFractionDigits: 0,
}
</script>

<template>
  <UModal
    v-model:open="open"
    title="Symulator wpłaty"
    :description="portfolio?.name ?? ''"
    :ui="{ content: 'max-w-[820px]' }"
  >
    <template #body>
      <div
        v-if="!portfolio || rows.length === 0"
        class="text-center text-muted py-4"
      >
        Brak aktywów w portfelu.
      </div>
      <div v-else class="space-y-4">
        <div class="flex flex-col md:flex-row items-center gap-2">
          <div class="flex items-center gap-2 w-full">
            <UiInputNumber
              :model-value="isFreeMode ? totalOut : depositAmount"
              name="depositAmount"
              :disabled="isFreeMode"
              :required="false"
              :min="0"
              :format-options="amountFormat"
              placeholder="Kwota do wpłaty"
              class="flex-1"
              @update:model-value="(val) => onDepositEdit(val ?? null)"
            />

            <UTooltip text="Resetuj do sugestii">
              <UButton
                icon="i-lucide-rotate-ccw"
                variant="outline"
                color="neutral"
                class="shrink-0"
                :disabled="manualAmounts.size === 0"
                @click="resetOverrides"
              />
            </UTooltip>
          </div>
          <USwitch
            v-model="autoSplit"
            label="Auto-podział"
            class="mx-1 shrink-0 ml-auto mt-1 md:mt-0"
          />
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-sm">
            <thead>
              <tr
                class="text-xs text-muted text-left border-b border-default *:font-medium *:uppercase *:tracking-wide *:py-2 *:pr-6"
              >
                <th>Aktywo</th>
                <th>Obecnie</th>
                <th>Wpłata</th>
                <th>Po wpłacie</th>
                <th class="pr-2!">Odchylenie</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="entry in rows"
                :key="entry.id"
                class="border-b border-default last:border-0"
              >
                <td class="py-3 pr-6 max-w-50">
                  <div class="flex items-center gap-2">
                    <span
                      class="w-2.5 h-2.5 rounded-sm shrink-0"
                      :style="{
                        background: ASSET_TYPE_META[entry.asset.type].color,
                      }"
                    />
                    <span class="font-medium truncate"
                      >{{ entry.asset.name }} asjkdh ajkshd jkahsd kj</span
                    >
                  </div>
                  <p v-if="entry.targetPercent" class="text-xs text-muted mt-1">
                    cel: {{ formatPercent(parseFloat(entry.targetPercent)) }}%
                    <template v-if="entry.maxDeviation">
                      ±
                      {{ formatPercent(parseFloat(entry.maxDeviation), 0) }} pp
                    </template>
                  </p>
                </td>

                <td class="py-3 pr-6 font-mono">
                  {{
                    formatCurrency(entry.effectiveValue, { includeZero: true })
                  }}
                </td>

                <td class="py-3 pr-6">
                  <div class="flex items-center gap-1">
                    <UiInputNumber
                      :model-value="rowAmount(entry.id)"
                      :name="`amount-${entry.id}`"
                      :required="false"
                      :min="0"
                      :format-options="amountFormat"
                      class="w-44"
                      @update:model-value="
                        (val) => onAmountEdit(entry.id, val ?? null)
                      "
                    />
                    <UTooltip text="Przywróć sugerowaną kwotę" class="w-fit">
                      <UButton
                        icon="i-lucide-rotate-ccw"
                        variant="outline"
                        color="neutral"
                        :disabled="!isFixedMode || !manualAmounts.has(entry.id)"
                        class="shrink-0 size-8 *:size-4 justify-center"
                        @click="unlock(entry.id)"
                      />
                    </UTooltip>
                  </div>
                </td>

                <td class="py-3 pr-6">
                  <p class="font-mono">
                    {{
                      formatCurrency(rowAfter(entry).newValue, {
                        includeZero: true,
                      })
                    }}
                  </p>
                  <p class="text-xs text-muted">
                    {{ formatPercent(rowAfter(entry).newPercent) }}%
                  </p>
                </td>

                <td class="py-3">
                  <UBadge
                    v-if="rowAfter(entry).deviation != null"
                    variant="soft"
                    :color="rowAfter(entry).isDrifting ? 'warning' : 'neutral'"
                    class="font-mono"
                  >
                    {{ rowAfter(entry).deviation! > 0 ? '+' : ''
                    }}{{ formatPercent(rowAfter(entry).deviation!) }} pp
                  </UBadge>
                  <span v-else class="text-muted">—</span>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </template>
  </UModal>
</template>
