export const useAssetsStore = defineStore('assets', () => {
  const assets = ref<Asset[]>([])
  const loading = ref(false)
  const loaded = ref(false)

  const fetch = useRequestFetch()

  const fetchAssets = async ({ force }: { force?: boolean } = {}) => {
    if (loaded.value && !force) return

    loading.value = true
    try {
      const res = await fetch<APIResponse<Asset[]>>('/api/investments/assets')
      assets.value = res.data
      loaded.value = true
    } finally {
      loading.value = false
    }
  }

  return {
    assets,
    loading,
    loaded,
    fetchAssets,
  }
})
