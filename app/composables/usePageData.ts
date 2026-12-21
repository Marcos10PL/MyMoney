const LAST_DATA_LIMIT = 50

export const usePageData = <T>(
  key: MaybeRefOrGetter<string>,
  load: (fetch: typeof $fetch) => Promise<T>,
  errorText: string
) => {
  const fetch = useRequestFetch()
  const {
    data: fetched,
    status,
    error,
    refresh,
  } = useAsyncData(
    computed(() => toValue(key)),
    async () => (await load(fetch)) ?? null,
    { lazy: true }
  )

  const last = useState('last-data', () => new Map<string, unknown>())
  if (import.meta.client)
    watch(
      fetched,
      (value) => {
        if (value == null) return
        const cache = last.value
        const k = toValue(key)
        // re-set on every fetch: the first key is the one seen longest ago
        cache.delete(k)
        // raw: the cache only hands it back, nothing watches inside it
        cache.set(k, typeof value === 'object' ? markRaw(value) : value)
        for (const old of [...cache.keys()].slice(0, -LAST_DATA_LIMIT))
          cache.delete(old)
      },
      { immediate: true }
    )
  const data = computed(
    () => fetched.value ?? (last.value.get(toValue(key)) as T | undefined)
  )

  const { showError } = useToasts()
  onMounted(() =>
    watch(error, (e) => e && showError(errorText), { immediate: true })
  )
  const pending = computed(
    () => status.value === 'idle' || status.value === 'pending'
  )
  const loading = computed(() => pending.value && data.value == null)
  return { data, pending, loading, refresh }
}

export const usePortfolios = () =>
  usePageData(
    'portfolios',
    (fetch) =>
      fetch<APIResponse<PortfolioListItem[]>>(
        '/api/investments/portfolios'
      ).then((r) => r.data),
    'Nie udało się pobrać portfeli'
  )
