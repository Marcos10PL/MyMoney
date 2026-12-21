<script setup lang="ts">
const { asset } = defineProps<{ asset: Asset }>()
const emit = defineEmits<{
  trade: []
  valuate: []
  edit: []
  delete: []
}>()

const meta = computed(() => ASSET_TYPE_META[asset.type])
const sparkColor = computed(() =>
  isZeroAt(asset.profitPercent, 1)
    ? 'var(--ui-text-muted)'
    : asset.profitPercent! > 0
      ? 'var(--mm-gain)'
      : 'var(--mm-loss)'
)
</script>

<template>
  <div
    role="group"
    :aria-label="asset.name"
    class="relative flex flex-col gap-3 rounded-xl border border-default bg-muted p-4 transition-colors hover:border-primary/50 has-[[data-open]:focus-visible]:ring-2 has-[[data-open]:focus-visible]:ring-primary"
  >
    <div class="flex items-start gap-3">
      <span
        class="size-9 rounded-lg flex items-center justify-center shrink-0"
        :style="assetTypeBox(asset.type)"
      >
        <UIcon :name="meta.icon" class="size-4" />
      </span>
      <div class="min-w-0 flex-1">
        <NuxtLink
          :to="`${LINKS.ASSETS}/${asset.id}`"
          data-open
          class="block text-sm font-medium text-highlighted truncate outline-none after:absolute after:inset-0 after:rounded-xl"
        >
          {{ asset.name }}
        </NuxtLink>
        <p class="text-caption text-muted truncate">
          {{ asset.description || meta.label }}
        </p>
      </div>
      <UiCardActions class="relative">
        <UiActionButton
          icon="i-lucide-arrow-left-right"
          label="Kup / sprzedaj"
          @click="emit('trade')"
        />
        <UiActionButton
          icon="i-lucide-gauge"
          label="Nowa wycena"
          @click="emit('valuate')"
        />
        <UiActionButton action="edit" @click="emit('edit')" />
        <UiActionButton action="delete" @click="emit('delete')" />
      </UiCardActions>
    </div>

    <div class="flex items-end gap-4">
      <div class="min-w-0">
        <p class="text-xl font-bold text-highlighted tabular-nums">
          <UiAmount
            :value="asset.currentValue"
            :options="{ includeZero: true }"
          />
        </p>
        <p
          class="text-sm font-medium tabular-nums truncate"
          :class="netClass(asset.profit)"
        >
          <UiAmount
            :value="asset.profit"
            :options="{ includeZero: true, signed: true }"
          />
          <span class="ms-1.5 text-xs">
            {{ formatSignedPercent(asset.profitPercent ?? 0) }}
          </span>
        </p>
      </div>
      <div class="flex-1 max-w-48 h-12 ms-auto">
        <UiSparkline
          v-if="asset.sparkline.length > 1"
          :values="asset.sparkline"
          :color="sparkColor"
          class="w-full h-full"
        />
      </div>
    </div>
  </div>
</template>
