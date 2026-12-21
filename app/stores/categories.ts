import type { CategoryBody } from '#shared/schemas'

export const useCategoriesStore = defineStore('categories', () => {
  const categories = ref<Category[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const fetch = useRequestFetch()

  const fetchCategories = async ({ force }: { force?: boolean } = {}) => {
    if (loaded.value && !force) return

    loading.value = true
    try {
      const res = await fetch<APIResponse<Category[]>>('/api/categories')
      categories.value = res.data
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  const createCategory = async (body: CategoryBody) => {
    const res = await $fetch<APIResponse<Category>>('/api/categories', {
      method: 'POST',
      body,
    })
    categories.value.unshift(res.data)
  }

  const updateCategory = async (id: string, body: CategoryBody) => {
    const res = await $fetch<APIResponse<Category>>(`/api/categories/${id}`, {
      method: 'PUT',
      body,
    })
    const index = categories.value.findIndex((c) => c.id === id)
    const old = categories.value[index]
    // the response has no counts: the transactions stay where they were
    if (old)
      categories.value[index] = {
        ...res.data,
        usageCount: old.usageCount,
        transactionsCount: old.transactionsCount,
      }
  }

  const deleteCategory = async (
    id: string,
    query: { moveTo?: string; withTransactions?: boolean } = {}
  ) => {
    const { moveTo } = query
    await $fetch(`/api/categories/${id}`, { method: 'DELETE', query })
    categories.value = categories.value.filter((c) => c.id !== id)
    if (moveTo) await fetchCategories({ force: true })
  }

  return {
    categories,
    loading,
    loaded,
    fetchCategories,
    createCategory,
    updateCategory,
    deleteCategory,
  }
})
