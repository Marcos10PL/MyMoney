<script setup lang="ts">
import type { CommandPaletteGroup, CommandPaletteItem } from '@nuxt/ui'

const { addTransaction, editTransaction, openAccount, openCategory } =
  useModals()
const accountsStore = useAccountsStore()
const categoriesStore = useCategoriesStore()

const uiStore = useUiStore()
const { commandPaletteOpen: open, hideAmounts } = storeToRefs(uiStore)

defineShortcuts({
  meta_k: () => {
    open.value = !open.value
  },
})

const go = (to: Parameters<typeof navigateTo>[0]) => () => {
  open.value = false
  navigateTo(to)
}

const searchTerm = ref('')
const term = useDebounce(computed(() => searchTerm.value.trim()))
const results = ref<SearchResults | null>(null)
const searching = ref(false)

const waiting = computed(
  () => searching.value || searchTerm.value.trim() !== term.value
)

watch(term, async (q) => {
  if (q.length < 2) {
    results.value = null
    return
  }
  searching.value = true
  try {
    const res = await $fetch('/api/search', { query: { q } })
    if (q === term.value) results.value = res.data
  } catch {
    if (q === term.value) results.value = null
  } finally {
    if (q === term.value) searching.value = false
  }
})
watch(open, (isOpen) => {
  if (!isOpen) searchTerm.value = ''
})

const editFromSearch = (row: Transaction) => async () => {
  open.value = false
  if (await editTransaction(row)) await refreshNuxtData()
}

const editAccount = (id: string) => async () => {
  open.value = false
  await accountsStore.fetchAccounts()
  const row = accountsStore.accounts.find((a) => a.id === id)
  if (row && (await openAccount({ row }))) await refreshNuxtData()
}

const editCategory = (id: string) => async () => {
  open.value = false
  await categoriesStore.fetchCategories()
  const row = categoriesStore.categories.find((c) => c.id === id)
  if (row && (await openCategory({ row }))) await refreshNuxtData()
}

const found = (
  id: string,
  label: string,
  items: CommandPaletteItem[]
): CommandPaletteGroup<CommandPaletteItem>[] =>
  items.length ? [{ id, label, items, ignoreFilter: true }] : []

const searchGroups = computed(() => {
  const r = results.value
  if (!r) return []
  return [
    ...found('transactions', 'Transakcje', [
      ...r.transactions.map((t) => ({
        label: t.name,
        suffix: formatDate(t.date),
        icon: TRANSACTION_TYPE_VISUALS[t.type].icon,
        onSelect: editFromSearch(t),
      })),
      ...(r.transactionsTotal > r.transactions.length
        ? [
            {
              label: `Wszystkie pasujące (${r.transactionsTotal})`,
              icon: 'i-lucide-list',
              onSelect: go(
                transactionsLink({ search: term.value, period: RANGE_ALL })
              ),
            },
          ]
        : []),
    ]),
    ...found(
      'account-transactions',
      'Transakcje konta',
      r.accounts.map((a) => ({
        label: a.name,
        suffix: a.bankName ?? undefined,
        icon: 'i-lucide-list',
        onSelect: go(transactionsLink({ accountId: a.id, period: RANGE_ALL })),
      }))
    ),
    ...found(
      'category-transactions',
      'Transakcje kategorii',
      r.categories.map((c) => ({
        label: c.name,
        suffix: CATEGORY_TYPES_LABELS[c.type],
        icon: 'i-lucide-list',
        onSelect: go(transactionsLink({ categoryId: c.id, period: RANGE_ALL })),
      }))
    ),
    ...found(
      'assets',
      'Aktywa',
      r.assets.map((a) => ({
        label: a.name,
        suffix: ASSET_TYPE_META[a.type].label,
        icon: ASSET_TYPE_META[a.type].icon,
        onSelect: go(`${LINKS.ASSETS}/${a.id}`),
      }))
    ),
    ...found(
      'portfolios',
      'Portfele',
      r.portfolios.map((p) => ({
        label: p.name,
        icon: 'i-lucide-briefcase',
        onSelect: go(`${LINKS.PORTFOLIOS}/${p.id}`),
      }))
    ),
    ...found(
      'accounts',
      'Konta',
      r.accounts.map((a) => ({
        label: a.name,
        suffix: a.bankName ?? undefined,
        icon: 'i-lucide-wallet',
        onSelect: editAccount(a.id),
      }))
    ),
    ...found(
      'categories',
      'Kategorie',
      r.categories.map((c) => ({
        label: c.name,
        suffix: CATEGORY_TYPES_LABELS[c.type],
        icon: 'i-lucide-tag',
        onSelect: editCategory(c.id),
      }))
    ),
  ]
})

const groups = computed<CommandPaletteGroup<CommandPaletteItem>[]>(() => [
  ...searchGroups.value,
  {
    id: 'actions',
    label: 'Akcje',
    items: [
      {
        label: 'Dodaj transakcję',
        icon: 'i-lucide-plus',
        onSelect: () => {
          open.value = false
          addTransaction()
        },
      },
      {
        label: hideAmounts.value ? 'Pokaż kwoty' : 'Ukryj kwoty',
        icon: hideAmounts.value ? 'i-lucide-eye' : 'i-lucide-eye-off',
        onSelect: () => {
          uiStore.toggleHideAmounts()
          open.value = false
        },
      },
    ],
  },
  {
    id: 'pages',
    label: 'Strony',
    items: NAV_ITEMS.map(({ label, icon, to }) => ({
      label,
      icon,
      onSelect: go(to),
    })),
  },
])
</script>

<template>
  <UModal
    v-model:open="open"
    title="Wyszukiwanie"
    :ui="{ content: 'sm:max-w-xl rounded-2xl' }"
  >
    <template #content>
      <UCommandPalette
        v-model:search-term="searchTerm"
        :groups="groups"
        :loading="waiting"
        placeholder="Szukaj transakcji, kont, aktywów, stron..."
        :input="{ maxlength: VALIDATION.SEARCH_MAX_LENGTH }"
        class="h-96"
        :close="true"
        @update:open="open = $event"
      >
        <template #empty>
          {{ waiting ? 'Szukanie…' : 'Brak wyników' }}
        </template>
      </UCommandPalette>
    </template>
  </UModal>
</template>
