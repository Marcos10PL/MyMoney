<script setup lang="ts">
useHead({ title: 'Konta' })
const store = useAccountsStore()
const banksStore = useBanksStore()
const {
  openAccount,
  openAccountDelete,
  openAccountReconcile,
  openBank,
  confirm,
} = useModals()

const { pending: firstLoad } = usePageData(
  'accounts-page',
  // balances change with every transaction: fresh ones on each visit
  () =>
    Promise.all([
      store.fetchAccounts({ force: true }),
      banksStore.fetchBanks(),
    ]),
  'Nie udało się pobrać kont'
)
const showSkeleton = computed(
  () => !store.loaded && (store.loading || firstLoad.value)
)
const showBanksSkeleton = computed(
  () => !banksStore.loaded && (banksStore.loading || firstLoad.value)
)

const active = computed(() => store.accounts.filter((a) => a.isActive))
const inactive = computed(() => store.accounts.filter((a) => !a.isActive))

const { usePreference } = usePreferencesStore()
const showInactive = usePreference('accountsShowInactive', false)
const shown = computed(() =>
  showInactive.value ? store.accounts : active.value
)
const total = computed(() => sumBy(shown.value, (a) => a.balance))

const byType = usePreference('accountsGroupByType', false)

type Group = {
  key: string
  name: string
  preset: { bankId?: string; type?: AppAccountType }
  accounts: Account[]
}

const typeOrder = Object.keys(ACCOUNT_TYPES_LABELS)
const byTypeOrder = (a: Group, b: Group) =>
  typeOrder.indexOf(a.key) - typeOrder.indexOf(b.key)

const byTotal = (a: Group & { total: number }, b: Group & { total: number }) =>
  !a.key || !b.key ? (a.key ? -1 : 1) : b.total - a.total

const groups = computed(() => {
  const map = new Map<string, Group>()
  for (const account of shown.value) {
    const key = byType.value ? account.type : (account.bank?.id ?? '')
    const group = map.get(key) ?? {
      key,
      name: byType.value
        ? ACCOUNT_TYPES_LABELS[account.type]
        : (account.bank?.name ?? 'Pozostałe'),
      preset: byType.value
        ? { type: account.type }
        : { bankId: account.bank?.id },
      accounts: [],
    }
    group.accounts.push(account)
    map.set(key, group)
  }
  return [...map.values()]
    .map((g) => ({
      ...g,
      total: sumBy(g.accounts, (a) => a.balance),
      accounts: g.accounts.sort(
        (a, b) =>
          Number(b.isActive) - Number(a.isActive) || b.balance - a.balance
      ),
    }))
    .sort(byType.value ? byTypeOrder : byTotal)
})

const addAccount = (preset: Group['preset'] = {}) =>
  openAccount({ row: null, ...preset })
const editAccount = (account: Account) => openAccount({ row: account })

// every period: the default (this month) may well have none
const accountLink = (account: Account) =>
  transactionsLink({ accountId: account.id, period: RANGE_ALL })

const deleteAccount = (account: Account) => openAccountDelete({ account })
const reconcileAccount = (account: Account) => openAccountReconcile({ account })

const bankCounts = (bankId: string) => {
  const own = store.accounts.filter((a) => a.bank?.id === bankId)
  const inactive = own.filter((a) => !a.isActive).length
  return {
    total: `${own.length} ${plural(own.length, ['konto', 'konta', 'kont'])}`,
    inactive: inactive
      ? `w tym ${inactive} ${plural(inactive, ['nieaktywne', 'nieaktywne', 'nieaktywnych'])}`
      : null,
  }
}

const bankSearch = ref('')
const sortedBanks = computed(() => {
  const term = bankSearch.value.trim().toLowerCase()
  return banksStore.banks
    .filter((b) => !term || b.name.toLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name, 'pl'))
})

const addBank = () => openBank({ row: null })

// a renamed institution shows on the account cards too
const editBank = async (bank: AppBank) => {
  if (await openBank({ row: bank })) store.fetchAccounts({ force: true })
}

const deleteBank = (bank: AppBank) =>
  confirm({
    title: `Usunąć instytucję „${bank.name}”?`,
    description:
      'Należące do niej konta zostaną bez przypisanej instytucji. Tej operacji nie można cofnąć.',
    successMessage: 'Instytucja została usunięta',
    errorMessage: 'Nie udało się usunąć instytucji',
    onConfirm: async () => {
      await banksStore.deleteBank(bank.id)
      await store.fetchAccounts({ force: true })
    },
  })
</script>

<template>
  <div>
    <SubHeader
      title="Konta"
      create-button
      create-label="Dodaj konto"
      @create="addAccount()"
    />

    <div class="grid grid-cols-1 @5xl/main:grid-cols-12 gap-4 items-start">
      <div class="@container/accounts @5xl/main:col-span-8 space-y-4">
        <UCard
          :ui="{
            body: 'p-5 sm:p-5 flex flex-col items-start gap-3 @xl/main:flex-row @xl/main:items-center @xl/main:justify-between @xl/main:gap-4',
          }"
        >
          <div>
            <p class="mm-label">
              {{
                showInactive
                  ? 'Łącznie na wszystkich kontach'
                  : 'Łącznie na aktywnych kontach'
              }}
            </p>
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
            class="self-end flex flex-col items-end gap-2 @xl/main:self-auto"
          >
            <USwitch
              v-model="byType"
              label="Grupuj po typie"
              :ui="{ root: 'flex-row-reverse', wrapper: 'ms-0 me-2' }"
            />
            <USwitch
              v-if="inactive.length"
              v-model="showInactive"
              :label="`Pokaż nieaktywne (${inactive.length})`"
              :ui="{ root: 'flex-row-reverse', wrapper: 'ms-0 me-2' }"
            />
          </div>
        </UCard>

        <section v-if="showSkeleton" class="space-y-4">
          <UiGroupHeaderSkeleton />
          <div class="grid grid-cols-1 @3xl/accounts:grid-cols-2 gap-3">
            <UiCardSkeleton v-for="i in 4" :key="i" />
          </div>
        </section>

        <UiAddTile
          v-else-if="!store.accounts.length"
          label="Dodaj pierwsze konto"
          class="w-full min-h-40"
          @click="addAccount()"
        />

        <section v-for="group in groups" :key="group.key" class="space-y-4">
          <div class="flex items-center gap-3 px-1">
            <span class="flex items-center gap-2">
              <h2 class="mm-label">{{ group.name }}</h2>
              <UiAddButton
                :label="
                  group.preset.bankId || group.preset.type
                    ? `Dodaj konto: ${group.name}`
                    : 'Dodaj konto'
                "
                @click="addAccount(group.preset)"
              />
            </span>
            <span class="flex-1 border-t border-default" />
            <span class="text-sm text-muted tabular-nums">
              <UiAmount :value="group.total" :options="{ includeZero: true }" />
            </span>
          </div>
          <div class="grid grid-cols-1 @3xl/accounts:grid-cols-2 gap-3">
            <AccountsCard
              v-for="account in group.accounts"
              :key="account.id"
              :account="account"
              :show-bank="byType"
              :transactions-link="accountLink(account)"
              @edit="editAccount(account)"
              @reconcile="reconcileAccount(account)"
              @delete="deleteAccount(account)"
            />
          </div>
        </section>
      </div>

      <div
        class="@5xl/main:col-span-4 @max-5xl/main:mt-2 @max-5xl/main:pt-6 @max-5xl/main:border-t @max-5xl/main:border-default"
      >
        <UiPanel title="Instytucje">
          <UInput
            v-if="!showBanksSkeleton && banksStore.banks.length > SEARCH_FROM"
            v-model="bankSearch"
            :maxlength="VALIDATION.SEARCH_MAX_LENGTH"
            placeholder="Szukaj..."
            aria-label="Szukaj instytucji"
            icon="i-lucide-search"
            class="mb-4.5 w-full"
          />
          <ul v-if="showBanksSkeleton" class="divide-y divide-default">
            <UiListRow v-for="i in 3" :key="i" loading subtitle="" />
          </ul>
          <ul v-else-if="sortedBanks.length" class="divide-y divide-default">
            <UiListRow
              v-for="bank in sortedBanks"
              :key="bank.id"
              :title="bank.name"
            >
              <template #subtitle>
                <p class="text-caption text-muted truncate">
                  {{ bankCounts(bank.id).total
                  }}<span class="sr-only"> kont</span
                  ><template v-if="bankCounts(bank.id).inactive">,</template>
                  <span v-if="bankCounts(bank.id).inactive" class="text-dimmed">
                    {{ ` ${bankCounts(bank.id).inactive}`
                    }}<span class="sr-only"> nieaktywnych</span>
                  </span>
                </p>
              </template>
              <template #trailing>
                <UiActionButton
                  action="edit"
                  :subject="bank.name"
                  @click="editBank(bank)"
                />
                <UiActionButton
                  action="delete"
                  :subject="bank.name"
                  @click="deleteBank(bank)"
                />
              </template>
            </UiListRow>
          </ul>
          <UiEmptyState v-else-if="bankSearch.trim()">
            Nic nie znaleziono
          </UiEmptyState>
          <UiAddTile
            v-if="!showBanksSkeleton"
            label="Dodaj instytucję"
            class="min-h-14"
            :class="sortedBanks.length && 'mt-3'"
            @click="addBank"
          />
        </UiPanel>
      </div>
    </div>
  </div>
</template>
