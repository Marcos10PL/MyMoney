import type { BankBody } from '#shared/schemas'

export const useBanksStore = defineStore('banks', () => {
  const banks = ref<AppBank[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const fetch = useRequestFetch()

  const fetchBanks = async ({ force }: { force?: boolean } = {}) => {
    if (loaded.value && !force) return

    loading.value = true
    try {
      const res = await fetch<APIResponse<AppBank[]>>('/api/banks')
      banks.value = res.data
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  const createBank = async (body: BankBody) => {
    const res = await $fetch<APIResponse<AppBank>>('/api/banks', {
      method: 'POST',
      body,
    })
    banks.value.unshift(res.data)
  }

  const updateBank = async (id: string, body: BankBody) => {
    const res = await $fetch<APIResponse<AppBank>>(`/api/banks/${id}`, {
      method: 'PUT',
      body,
    })
    const idx = banks.value.findIndex((b) => b.id === id)
    if (idx !== -1) banks.value[idx] = res.data
  }

  const deleteBank = async (id: string) => {
    await $fetch(`/api/banks/${id}`, {
      method: 'DELETE',
    })
    banks.value = banks.value.filter((b) => b.id !== id)
  }

  return {
    banks,
    loading,
    loaded,
    fetchBanks,
    createBank,
    updateBank,
    deleteBank,
  }
})
