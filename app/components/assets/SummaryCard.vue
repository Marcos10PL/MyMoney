<script setup lang="ts">
const { asset, lastValuation } = defineProps<{
  asset: Asset | undefined
  loading: boolean
  lastValuation: string | null | undefined
}>()
const emit = defineEmits<{ valuate: [] }>()

const STALE_DAYS = 90

const valuationNote = computed(() => {
  if (lastValuation === undefined) return null
  if (lastValuation === null)
    return {
      text: 'Brak wyceny (wartość to tylko wkład, zwrot wynosi 0)',
      warn: true,
    }
  const days = (Date.now() - new Date(lastValuation).getTime()) / 86_400_000
  const text = `Ostatnia wycena: ${formatDate(lastValuation)}`
  return days > STALE_DAYS
    ? { text: `${text}, warto ją odświeżyć`, warn: true }
    : { text, warn: false }
})

const figures = computed(() => [
  { label: 'Wkład', amount: asset?.costBasis ?? 0 },
  {
    label: 'Zwrot',
    amount: asset?.profit ?? 0,
    signed: true,
    percent: asset?.profitPercent ?? null,
    class: netClass(asset?.profit ?? 0),
  },
])
</script>

<template>
  <UCard
    :ui="{
      root: '@container flex flex-col',
      body: 'p-5 sm:p-5 flex-1 flex flex-col justify-between gap-3',
    }"
  >
    <div class="flex items-center gap-3 min-w-0">
      <UiSkeleton v-if="loading" class="size-9 rounded-lg shrink-0" />
      <span
        v-else-if="asset"
        class="size-9 rounded-lg flex items-center justify-center shrink-0"
        :style="assetTypeBox(asset.type)"
      >
        <UIcon :name="ASSET_TYPE_META[asset.type].icon" class="size-4" />
      </span>
      <div class="min-w-0">
        <template v-if="loading">
          <UiSkeletonText class="font-semibold" width="w-32" />
          <UiSkeletonText class="text-caption" width="w-24" />
        </template>
        <template v-else-if="asset">
          <div class="flex items-center gap-1 min-w-0">
            <h1 class="font-semibold text-highlighted truncate">
              {{ asset.name }}
            </h1>
            <!-- one line high: the button may stick out, not push -->
            <span v-if="asset.description" class="h-6 flex items-center">
              <UiInfoPopover
                :description="asset.description"
                tooltip="Opis"
                variant="ghost"
                size="xs"
                align="start"
              />
            </span>
          </div>
          <p class="text-caption text-muted truncate">
            {{ ASSET_TYPE_META[asset.type].label }}
          </p>
        </template>
      </div>
    </div>
    <div
      class="grid grid-cols-1 @md:grid-cols-2 @2xl:grid-cols-[minmax(0,1.4fr)_repeat(var(--figures),minmax(0,1fr))] gap-x-6 gap-y-4 items-baseline-last"
      :style="{ '--figures': figures.length }"
    >
      <div class="@md:col-span-2 @2xl:col-span-1 min-w-0">
        <UiSkeletonText
          v-if="loading"
          class="text-3xl font-bold"
          width="w-56"
        />
        <p
          v-else-if="asset"
          class="text-3xl font-bold text-highlighted tabular-nums"
        >
          <UiAmount
            :value="asset.currentValue"
            :options="{ includeZero: true }"
          />
        </p>
      </div>
      <div v-for="f in figures" :key="f.label" class="min-w-0">
        <p class="mm-label">{{ f.label }}</p>
        <UiSkeletonText
          v-if="loading"
          class="text-lg font-semibold"
          width="w-28"
        />
        <p
          v-else
          class="text-lg font-semibold tabular-nums whitespace-nowrap"
          :class="f.class || 'text-highlighted'"
        >
          <UiAmount
            :value="f.amount"
            :options="{ includeZero: true, signed: f.signed }"
          />
          <span v-if="f.percent != null" class="ms-1.5 text-sm font-medium">{{
            formatSignedPercent(f.percent)
          }}</span>
        </p>
      </div>
    </div>
    <div class="flex items-center gap-2 min-h-6">
      <UiSkeletonText v-if="!valuationNote" class="text-caption" width="w-36" />
      <template v-else>
        <p
          class="text-caption flex items-center gap-1.5"
          :class="valuationNote.warn ? 'text-mm-warning-text' : 'text-muted'"
        >
          <UIcon
            v-if="valuationNote.warn"
            name="i-lucide-triangle-alert"
            class="size-3.5 shrink-0"
          />
          {{ valuationNote.text }}
        </p>
        <UButton
          v-if="valuationNote.warn"
          label="Dodaj wycenę"
          size="xs"
          variant="soft"
          @click="emit('valuate')"
        />
      </template>
    </div>
  </UCard>
</template>
