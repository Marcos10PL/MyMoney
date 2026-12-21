<script setup lang="ts">
import { portfolioItemFormSchema, type PortfolioItemForm } from '~/schemas'

const { portfolioId, section, row, portfolios } = defineProps<{
  portfolioId: string
  section: PortfolioSection | null
  row: PortfolioItem | null
  portfolios: Portfolio[]
}>()

const open = defineModel<boolean>('open', { default: false })
const emit = defineEmits<{ close: [success?: boolean] }>()

const accountsStore = useAccountsStore()
const assetsStore = useAssetsStore()
onMounted(() => {
  accountsStore.fetchAccounts({ force: true })
  assetsStore.fetchAssets({ force: true })
})

const state = reactive<PortfolioItemForm>({
  kind: row?.holding.kind ?? HOLDING_KINDS.ASSET,
  holdingId: row?.holding.id ?? '',
  share:
    row?.allocatedAmount == null
      ? 'whole'
      : row.allocationMode === ALLOCATION_MODES.COST
        ? 'cost'
        : 'value',
  allocatedAmount: row?.allocatedAmount ?? null,
  gainWeight: row?.gainWeight ?? null,
  place: section?.name != null ? section.id : 'own',
  targetPercent: section?.name === null ? section.targetPercent : null,
  maxDeviation: section?.name === null ? section.maxDeviation : null,
})

const kindTiles = [
  { value: HOLDING_KINDS.ASSET, label: 'Aktywo', icon: 'i-lucide-chart-line' },
  { value: HOLDING_KINDS.ACCOUNT, label: 'Konto', icon: 'i-lucide-wallet' },
]
// off: the gain is shared in proportion to value
const ownGain = ref(state.gainWeight !== null)
watch(ownGain, (on) => {
  if (!on) state.gainWeight = null
})

watch(
  () => state.kind,
  () => {
    if (row) return
    state.holdingId = ''
    state.share = 'whole'
    state.allocatedAmount = null
    ownGain.value = false
  }
)

const allItems = computed(() =>
  portfolios.flatMap((p) =>
    p.sections.flatMap((s) => s.items.map((item) => ({ portfolio: p, item })))
  )
)
const inThisPortfolio = computed(
  () =>
    new Set(
      allItems.value
        .filter((x) => x.portfolio.id === portfolioId && x.item.id !== row?.id)
        .map((x) => `${x.item.holding.kind}:${x.item.holding.id}`)
    )
)

const accountGroups = useAccountGroups()
const assetGroups = useAssetGroups()
const holdingGroups = computed(() =>
  (state.kind === HOLDING_KINDS.ASSET ? assetGroups : accountGroups).value.map(
    (g) => ({
      ...g,
      items: g.items.filter(
        (i) => !inThisPortfolio.value.has(`${state.kind}:${i.value}`)
      ),
    })
  )
)

const holding = computed(() => {
  if (state.kind === HOLDING_KINDS.ASSET) {
    const a = assetsStore.assets.find((x) => x.id === state.holdingId)
    return a ? { value: a.currentValue, cost: a.costBasis } : null
  }
  const a = accountsStore.accounts.find((x) => x.id === state.holdingId)
  return a ? { value: a.balance, cost: a.balance } : null
})

const shareTiles = computed(() => {
  const tiles: {
    value: PortfolioItemForm['share']
    label: string
    icon: string
  }[] = [
    { value: 'whole', label: 'W całości', icon: 'i-lucide-circle' },
    { value: 'value', label: 'Część wartości', icon: 'i-lucide-pie-chart' },
  ]
  if (state.kind === HOLDING_KINDS.ASSET && (holding.value?.cost ?? 0) > 0)
    tiles.push({
      value: 'cost',
      label: 'Część kosztu zakupu',
      icon: 'i-lucide-receipt',
    })
  return tiles
})
watch(
  () => state.share,
  (share, prev) => {
    if (prev && share !== prev) state.allocatedAmount = null
  }
)

const placeTiles = computed(() => [
  { value: 'own', label: 'Osobno, z własnym celem', icon: 'i-lucide-square' },
  ...(portfolios.find((p) => p.id === portfolioId)?.sections ?? [])
    .filter((s) => s.name !== null)
    .map((s) => ({ value: s.id, label: s.name!, icon: 'i-lucide-layers' })),
])

const sameHolding = computed(() =>
  allItems.value.filter(
    (x) =>
      x.item.id !== row?.id &&
      x.item.holding.kind === state.kind &&
      x.item.holding.id === state.holdingId
  )
)

const elsewhere = computed(() => ({
  value: sumBy(
    sameHolding.value.filter((x) => x.item.allocatedAmount != null),
    (x) => x.item.value
  ),
  wholeIn: sameHolding.value.find((x) => x.item.allocatedAmount == null)
    ?.portfolio,
}))

const free = computed(() => {
  const h = holding.value
  if (!h) return 0
  const leftValue = Math.max(0, h.value - elsewhere.value.value)
  if (state.share !== 'cost') return leftValue
  return h.value > 0 ? (leftValue / h.value) * h.cost : h.cost
})

const gainLeft = computed(() =>
  Math.max(0, 100 - sumBy(sameHolding.value, (x) => x.item.gainWeight ?? 0))
)

const maxAmount = computed(
  () => Math.floor(Number((free.value * 100).toPrecision(15))) / 100
)

const blocked = computed(() => {
  if (!holding.value) return null
  if (state.share === 'whole' && elsewhere.value.wholeIn) return 'whole'
  if (
    state.share !== 'whole' &&
    (state.allocatedAmount ?? 0) > free.value + 0.005
  )
    return 'amount'
  if (
    state.kind === HOLDING_KINDS.ASSET &&
    (state.gainWeight ?? 0) > gainLeft.value + 0.005
  )
    return 'gain'
  return null
})

const base = `/api/investments/portfolios/${portfolioId}/items`
const { loading, changed, onSubmit, formId } = useModalForm<PortfolioItemForm>(
  state,
  {
    save: (d) => {
      const part = {
        allocatedAmount: d.share === 'whole' ? null : d.allocatedAmount,
        allocationMode:
          d.share === 'cost' ? ALLOCATION_MODES.COST : ALLOCATION_MODES.VALUE,
        gainWeight: d.kind === HOLDING_KINDS.ASSET ? d.gainWeight : null,
        sectionId: d.place === 'own' ? null : d.place,
        targetPercent: d.targetPercent,
        maxDeviation: d.maxDeviation,
      }
      return row
        ? $fetch(`${base}/${row.id}`, { method: 'PUT', body: part })
        : $fetch(base, {
            method: 'POST',
            body: {
              ...part,
              assetId: d.kind === HOLDING_KINDS.ASSET ? d.holdingId : null,
              accountId: d.kind === HOLDING_KINDS.ACCOUNT ? d.holdingId : null,
            },
          })
    },
    success: row ? 'Pozycja została zaktualizowana' : 'Pozycja została dodana',
    error: row
      ? 'Nie udało się zaktualizować pozycji'
      : 'Nie udało się dodać pozycji',
    close: () => emit('close', true),
  }
)
const submit = (event: { data: PortfolioItemForm }) =>
  !blocked.value && onSubmit(event)
</script>

<template>
  <UModal
    v-model:open="open"
    :title="row ? `Edytuj: ${row.holding.name}` : 'Dodaj do portfela'"
    :ui="{ content: 'sm:max-w-2xl' }"
  >
    <template #body>
      <UForm
        :id="formId"
        :schema="portfolioItemFormSchema"
        :state="state"
        class="space-y-4"
        @submit="submit"
      >
        <template v-if="!row">
          <UFormField name="kind" label="Typ" required>
            <UiTiles
              v-model="state.kind"
              :items="kindTiles"
              class="grid-cols-2"
            />
          </UFormField>
          <UiPickerField
            v-model="state.holdingId"
            name="holdingId"
            :label="state.kind === HOLDING_KINDS.ASSET ? 'Aktywo' : 'Konto'"
            :groups="holdingGroups"
            :loading="
              state.kind === HOLDING_KINDS.ASSET
                ? assetsStore.loading
                : accountsStore.loading
            "
            :search-placeholder="
              state.kind === HOLDING_KINDS.ASSET
                ? 'Szukaj aktywa...'
                : 'Szukaj konta lub instytucji...'
            "
            :empty-text="
              state.kind === HOLDING_KINDS.ASSET
                ? 'Brak wolnych aktywów'
                : 'Brak wolnych kont'
            "
          />
        </template>

        <template v-if="holding">
          <UFormField name="share" label="Przydział" required>
            <UiTiles
              v-model="state.share"
              :items="shareTiles"
              :class="
                shareTiles.length > 2
                  ? 'grid-cols-1 sm:grid-cols-3'
                  : 'grid-cols-2'
              "
            />
          </UFormField>

          <UiWarning v-if="state.share === 'whole' && elsewhere.wholeIn">
            Portfel „{{ elsewhere.wholeIn.name }}” obejmuje całą nieprzydzieloną
            część. Tu możliwy jest tylko przydział konkretnej kwoty, pomniejszy
            ona część portfela „{{ elsewhere.wholeIn.name }}”.
          </UiWarning>
          <p
            v-else-if="state.share === 'whole' && elsewhere.value > 0"
            class="text-sm text-muted -mt-2"
          >
            <span class="block">
              Przydzielone w innych portfelach:
              <UiAmount :value="elsewhere.value" />
            </span>
            <span class="block">
              Pozostała część dla tego portfela:
              <UiAmount :value="free" :options="{ includeZero: true }" />
            </span>
          </p>

          <UiInputNumber
            v-if="state.share !== 'whole'"
            v-model="state.allocatedAmount"
            name="allocatedAmount"
            :label="
              state.share === 'cost' ? 'Kwota kosztu zakupu' : 'Kwota wartości'
            "
            :min="0"
            :max="maxAmount"
            :format-options="{
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }"
          />
          <p
            v-if="state.share !== 'whole'"
            class="text-sm -mt-2"
            :class="blocked === 'amount' ? 'text-error' : 'text-muted'"
          >
            {{
              blocked === 'amount'
                ? 'Przekroczono dostępną kwotę:'
                : 'Dostępne do przydziału:'
            }}
            <UiAmount :value="free" :options="{ includeZero: true }" />
            <template v-if="elsewhere.wholeIn">
              (pozostała część: portfel „{{ elsewhere.wholeIn.name }}”)
            </template>
          </p>

          <UiInputNumber
            v-if="state.kind === HOLDING_KINDS.ASSET"
            v-model="state.gainWeight"
            name="gainWeight"
            label="Udział w zysku %"
            :required="false"
            :min="0"
            :max="100"
            :format-options="{ maximumFractionDigits: 2 }"
            :disabled="!ownGain"
            :placeholder="ownGain ? undefined : 'Proporcjonalnie do wartości'"
          >
            <template #hint>
              <USwitch
                v-model="ownGain"
                size="sm"
                aria-label="Własny udział w zysku"
              />
            </template>
          </UiInputNumber>
          <p
            v-if="state.kind === HOLDING_KINDS.ASSET && gainLeft < 100"
            class="text-sm -mt-2"
            :class="blocked === 'gain' ? 'text-error' : 'text-muted'"
          >
            Udział w zysku przydzielony w innych portfelach:
            {{ formatPercent(100 - gainLeft, 0) }}%. Dostępne:
            {{ formatPercent(gainLeft, 0) }}%.
          </p>
        </template>
        <UFormField
          v-if="placeTiles.length > 1"
          name="place"
          label="Gdzie"
          required
        >
          <UiTiles
            v-model="state.place"
            :items="placeTiles"
            class="grid-cols-1 sm:grid-cols-2"
          />
        </UFormField>
        <div
          v-if="state.place === 'own'"
          class="grid grid-cols-1 sm:grid-cols-2 gap-3"
        >
          <UiInputNumber
            v-model="state.targetPercent"
            name="targetPercent"
            label="Cel %"
            :required="false"
            :min="0"
            :max="100"
            :format-options="{ maximumFractionDigits: 2 }"
            placeholder="np. 30"
          />
          <UiInputNumber
            v-model="state.maxDeviation"
            name="maxDeviation"
            label="Maks. odchylenie (p.p.)"
            :required="false"
            :min="0"
            :max="100"
            :format-options="{ maximumFractionDigits: 2 }"
            placeholder="np. 5"
          />
        </div>
      </UForm>
    </template>
    <template #footer>
      <UiModalButtons
        :form="formId"
        :disabled="(!!row && !changed) || !!blocked"
        :label="row ? 'Zapisz' : 'Dodaj'"
        :loading="loading"
        type="primary"
        @cancel="open = false"
      />
    </template>
  </UModal>
</template>
