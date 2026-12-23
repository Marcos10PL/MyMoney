import type { AccountBody } from '#shared/schemas'

export const useAccountsStore = defineStore('accounts', () => {
  const accounts = ref<Account[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const fetch = useRequestFetch()

  const fetchAccounts = async ({ force }: { force?: boolean } = {}) => {
    if (loaded.value && !force) return

    loading.value = true
    try {
      const res = await fetch<APIResponse<Account[]>>('/api/accounts')
      accounts.value = res.data
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  const createAccount = async (body: AccountBody) => {
    const res = await $fetch<APIResponse<Account>>('/api/accounts', {
      method: 'POST',
      body,
    })
    accounts.value.unshift(res.data)
    return res.data
  }

  const updateAccount = async (id: string, body: AccountBody) => {
    const res = await $fetch<APIResponse<Account>>(`/api/accounts/${id}`, {
      method: 'PUT',
      body,
    })
    const idx = accounts.value.findIndex((a) => a.id === id)
    const old = accounts.value[idx]

    // the balance comes back: the opening may have moved it
    if (old) accounts.value[idx] = { ...res.data, usageCount: old.usageCount }
  }

  const deleteAccount = async (id: string, withTransfers = false) => {
    await $fetch(`/api/accounts/${id}`, {
      method: 'DELETE',
      query: { withTransfers },
    })
    accounts.value = accounts.value.filter((a) => a.id !== id)
    if (withTransfers) await fetchAccounts({ force: true })
  }

  return {
    accounts,
    loading,
    loaded,
    fetchAccounts,
    createAccount,
    updateAccount,
    deleteAccount,
  }
})
