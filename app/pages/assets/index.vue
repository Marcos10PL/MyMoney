<script setup lang="ts">
useHead({ title: 'Aktywa' })
const store = useAssetsStore()
const { openAsset, openAssetDelete, openAssetValue, openInvestmentBuy } =
  useModals()

const { pending } = usePageData(
  'assets-page',
  () => store.fetchAssets(),
  'Nie udało się pobrać aktywów'
)

const showSkeleton = computed(
  () => !store.loaded && (store.loading || pending.value)
)

const total = computed(() => sumBy(store.assets, (a) => a.currentValue))
const totalCost = computed(() => sumBy(store.assets, (a) => a.costBasis))
const totalGain = computed(() =>
  sumBy(store.assets, (a) => (a.costBasis > 0 ? a.profit : 0))
)

const groups = computed(() => {
  const order = Object.keys(ASSET_TYPE_META) as AppAssetType[]
  return order
    .map((type) => {
      const assets = store.assets
        .filter((a) => a.type === type)
        .sort((a, b) => b.currentValue - a.currentValue)
      return {
        type,
        name: ASSET_TYPE_META[type].label,
        assets,
        total: sumBy(assets, (a) => a.currentValue),
      }
    })
    .filter((g) => g.assets.length)
})

const refresh = () => store.fetchAssets({ force: true })

const addAsset = async (type?: AppAssetType) => {
  if (await openAsset({ row: null, type })) refresh()
}
const editAsset = async (asset: Asset) => {
  if (await openAsset({ row: asset })) refresh()
}
const valuate = async (asset: Asset) => {
  if (await openAssetValue({ assetId: asset.id })) refresh()
}
const trade = async (asset: Asset) => {
  if (await openInvestmentBuy({ preselectedAssetId: asset.id })) refresh()
}
const deleteAsset = async (asset: Asset) => {
  if (await openAssetDelete({ asset })) await refresh()
}
</script>

<template>
  <div>
    <SubHeader
      title="Aktywa"
      create-button
      create-label="Dodaj aktywo"
      @create="addAsset()"
    />

    <div class="space-y-4">
      <UCard
        :ui="{
          body: 'p-5 sm:p-5 flex flex-col gap-3 @xl/main:flex-row @xl/main:items-center @xl/main:justify-between',
        }"
      >
        <div>
          <p class="mm-label">Łącznie w aktywach</p>
          <UiSkeletonText
            v-if="showSkeleton"
            class="text-2xl font-bold mt-1"
            width="w-48"
          />
          <p v-else class="text-2xl font-bold text-highlighted mt-1">
            <UiAmount :value="total" :options="{ includeZero: true }" />
          </p>
        </div>
        <div
          v-if="showSkeleton"
          class="flex flex-wrap gap-x-12 gap-y-3 @xl/main:justify-end"
        >
          <div v-for="i in 2" :key="i">
            <UiSkeletonText
              class="mm-label @xl/main:justify-end"
              width="w-16"
            />
            <UiSkeletonText
              class="text-lg font-semibold mt-1 @xl/main:justify-end"
              width="w-28"
            />
          </div>
        </div>
        <div
          v-else-if="totalCost > 0"
          class="flex flex-wrap gap-x-12 gap-y-3 @xl/main:text-right"
        >
          <div>
            <p class="mm-label">Wkład</p>
            <p class="text-lg font-semibold mt-1 tabular-nums text-highlighted">
              <UiAmount :value="totalCost" :options="{ includeZero: true }" />
            </p>
          </div>
          <div>
            <p class="mm-label">Zwrot</p>
            <p
              class="text-lg font-semibold mt-1 tabular-nums"
              :class="netClass(totalGain)"
            >
              <UiAmount
                :value="totalGain"
                :options="{ includeZero: true, signed: true }"
              />
              <span class="ms-1.5 text-sm font-medium">{{
                formatSignedPercent(percentOf(totalGain, totalCost) ?? 0)
              }}</span>
            </p>
          </div>
        </div>
      </UCard>

      <section v-if="showSkeleton" class="space-y-4">
        <UiGroupHeaderSkeleton />
        <div class="@container/assets">
          <div
            class="grid grid-cols-1 @2xl/assets:grid-cols-2 @5xl/assets:grid-cols-3 gap-3"
          >
            <UiCardSkeleton v-for="i in 3" :key="i">
              <div class="flex items-end gap-4">
                <div>
                  <UiSkeletonText class="text-xl font-bold" width="w-36" />
                  <UiSkeletonText class="text-sm font-medium" width="w-24" />
                </div>
                <UiSkeleton class="flex-1 max-w-48 h-12 ms-auto rounded-lg" />
              </div>
            </UiCardSkeleton>
          </div>
        </div>
      </section>

      <UiAddTile
        v-else-if="!store.assets.length"
        label="Dodaj pierwsze aktywo"
        class="w-full min-h-40"
        @click="addAsset()"
      />

      <div v-else class="@container/assets space-y-4">
        <section v-for="group in groups" :key="group.type" class="space-y-4">
          <div class="flex items-center gap-3 px-1">
            <span class="flex items-center gap-2">
              <h2 class="mm-label">{{ group.name }}</h2>
              <UiAddButton
                :label="`Dodaj aktywo: ${group.name}`"
                @click="addAsset(group.type)"
              />
            </span>
            <span class="flex-1 border-t border-default" />
            <span class="text-sm text-muted tabular-nums">
              <UiAmount :value="group.total" :options="{ includeZero: true }" />
            </span>
          </div>
          <div
            class="grid grid-cols-1 @2xl/assets:grid-cols-2 @5xl/assets:grid-cols-3 gap-3"
          >
            <AssetsCard
              v-for="asset in group.assets"
              :key="asset.id"
              :asset="asset"
              @trade="trade(asset)"
              @valuate="valuate(asset)"
              @edit="editAsset(asset)"
              @delete="deleteAsset(asset)"
            />
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
