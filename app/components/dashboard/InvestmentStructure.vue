<script setup lang="ts">
const { investments, loading = false } = defineProps<{
  investments?: DashboardStats['investments']
  loading?: boolean
}>()
const { hideAmounts } = storeToRefs(useUiStore())
const { openAsset } = useModals()

const addAsset = async () => {
  if (await openAsset({ row: null })) await refreshNuxtData(DASHBOARD_STATS_KEY)
}

const groups = computed(() => {
  const list = investments?.byType ?? []
  const total = sumBy(list, (g) => g.value)
  return list
    .map(({ type, value }) => ({
      type,
      value,
      percent: percentOf(value, total) ?? 0,
      ...ASSET_TYPE_META[type],
    }))
    .sort((a, b) => b.value - a.value)
})

const totalValue = computed(() => sumBy(groups.value, (g) => g.value))

const boughtCost = computed(() => investments?.costBasis ?? 0)
const result = computed(() => investments?.gain ?? 0)
const totalCost = computed(() => totalValue.value - result.value)

const resultPercent = computed(() => percentOf(result.value, boughtCost.value))

const R = 38
const C = 2 * Math.PI * R
const GAP = 1.2
const segments = computed(() => {
  let offset = 0
  return groups.value.map((g) => {
    const len = (g.percent / 100) * C
    const seg = {
      color: g.color,
      dash: `${Math.max(len - GAP, 0.01)} ${C}`,
      offset: -offset,
    }
    offset += len
    return seg
  })
})
</script>

<template>
  <UiPanel
    title="Struktura inwestycji"
    link-label="Wszystkie"
    :link-to="LINKS.ASSETS"
  >
    <template v-if="loading">
      <div class="flex-1 flex flex-col @md:flex-row items-center gap-6">
        <div
          class="size-36 shrink-0 rounded-full border-13 border-(--ui-bg-elevated) animate-pulse"
        />
        <ul class="flex-1 w-full grid gap-y-2">
          <li
            v-for="i in 4"
            :key="i"
            class="grid grid-cols-[1fr_auto_3rem] items-center gap-3"
          >
            <UiSkeletonText class="text-sm" width="w-28" />
            <UiSkeletonText class="text-caption" width="w-14" />
            <UiSkeletonText class="text-sm font-bold justify-end" width="w-8" />
          </li>
        </ul>
      </div>
      <div
        class="flex justify-between gap-6 border-t border-default mt-5 pt-4 shrink-0"
      >
        <div
          v-for="i in 3"
          :key="i"
          class="flex flex-col even:items-center last:items-end"
        >
          <UiSkeletonText class="text-caption" width="w-14" />
          <UiSkeletonText class="font-bold" width="w-20" />
        </div>
      </div>
    </template>

    <template v-else-if="groups.length">
      <div class="flex-1 flex flex-col @md:flex-row items-center gap-6">
        <div class="relative size-36 shrink-0">
          <svg
            viewBox="0 0 100 100"
            class="size-full -rotate-90"
            aria-hidden="true"
          >
            <circle
              cx="50"
              cy="50"
              :r="R"
              fill="none"
              style="stroke: var(--ui-bg-accented)"
              stroke-width="13"
            />
            <circle
              v-for="(s, i) in segments"
              :key="i"
              cx="50"
              cy="50"
              :r="R"
              fill="none"
              stroke-width="13"
              :stroke="s.color"
              :stroke-dasharray="s.dash"
              :stroke-dashoffset="s.offset"
            />
          </svg>
          <div
            class="absolute inset-0 flex flex-col items-center justify-center"
          >
            <p class="text-base font-extrabold text-highlighted">
              <UiAmount :value="totalValue" compact />
            </p>
            <p class="text-muted text-xs">
              {{ investments?.count ?? 0 }}
              {{
                plural(investments?.count ?? 0, ['aktywo', 'aktywa', 'aktywów'])
              }}
            </p>
          </div>
        </div>

        <ul
          class="flex-1 w-full grid gap-y-2 gap-x-8"
          :class="
            groups.length > 4 &&
            '@2xl:grid-flow-col @2xl:grid-rows-[repeat(var(--legend-rows),auto)]'
          "
          :style="{ '--legend-rows': Math.ceil(groups.length / 2) }"
        >
          <li
            v-for="g in groups"
            :key="g.type"
            class="grid grid-cols-[1fr_auto_3rem] items-center gap-3 text-sm"
          >
            <span class="flex items-center gap-2 text-highlighted min-w-0">
              <span
                class="size-2.5 rounded-sm shrink-0"
                :style="{ backgroundColor: g.color }"
              />
              <span class="truncate">{{ g.label }}</span>
            </span>
            <span class="text-caption text-muted text-right">
              <UiAmount :value="g.value" :options="{ fractionDigits: 0 }" />
            </span>
            <span class="font-bold text-highlighted text-right tabular-nums">
              {{ Math.round(g.percent) }}%
            </span>
          </li>
        </ul>
      </div>

      <div
        class="flex flex-wrap justify-between gap-x-6 gap-y-3 border-t border-default mt-5 pt-4 shrink-0"
      >
        <div>
          <p class="text-caption text-muted">Wartość</p>
          <p class="font-bold text-highlighted">
            <UiAmount :value="totalValue" :options="{ fractionDigits: 0 }" />
          </p>
        </div>
        <div class="text-center">
          <p class="text-caption text-muted">Wkład</p>
          <p class="font-bold text-highlighted">
            <UiAmount :value="totalCost" :options="{ fractionDigits: 0 }" />
          </p>
        </div>
        <div class="text-right">
          <p class="text-caption text-muted">Zwrot</p>
          <p class="font-bold" :class="trendClass(result, 0)">
            <UiAmount
              :value="result"
              :options="{ fractionDigits: 0, includeZero: true, signed: true }"
            />
            <span
              v-if="resultPercent !== null && !hideAmounts"
              class="text-caption font-medium ml-1 tabular-nums"
            >
              {{ formatSignedPercent(resultPercent, 1) }}
            </span>
          </p>
        </div>
      </div>
    </template>

    <UiAddTile
      v-else
      label="Dodaj pierwsze aktywo"
      hint="obligacje, ETF, złoto, gotówka…"
      class="flex-1 min-h-40"
      @click="addAsset"
    />
  </UiPanel>
</template>
