import type { SortingState } from '@tanstack/vue-table'
import type { LocationQueryValue } from 'vue-router'
import { startOfMonth, today } from '@internationalized/date'
import { idField } from '#shared/schemas/fields'

type QueryValue = LocationQueryValue | LocationQueryValue[] | undefined

const one = (v: QueryValue) => (Array.isArray(v) ? v[0] : v) ?? undefined
const list = (v: QueryValue) =>
  (Array.isArray(v) ? v : [v]).filter((x): x is string => !!x)

const currentMonth = () => {
  const now = today(APP_TIMEZONE)
  return { from: startOfMonth(now).toString(), to: now.toString() }
}
const validDay = (v: string | undefined) =>
  v && /^\d{4}-\d{2}-\d{2}$/.test(v) && v >= MIN_DATE && v <= todayIso()
    ? v
    : undefined

const TYPES = Object.values(TRANSACTION_TYPES)
const isId = (v: string) => idField.safeParse(v).success
const DEFAULT_SORT = { id: 'date', desc: true }

export const useTransactionsQuery = (limit: number) => {
  const route = useRoute()
  const router = useRouter()

  const setQuery = (patch: Record<string, string | string[] | undefined>) =>
    router.replace({
      query: { ...route.query, page: undefined, ...patch },
    })

  // no params = current month; ?range=all = whole history
  const period = computed({
    get: () => {
      if (one(route.query.range) === RANGE_ALL) return {}
      const from = validDay(one(route.query.from))
      const to = validDay(one(route.query.to))
      return from || to ? { from, to } : currentMonth()
    },
    set: ({ from, to }: Period) => {
      const month = currentMonth()
      const isDefault = from === month.from && to === month.to
      setQuery({
        range: !from && !to ? RANGE_ALL : undefined,
        from: isDefault ? undefined : from,
        to: isDefault ? undefined : to,
      })
    },
  })

  const filters = computed<ListFilters>(() => ({
    types: list(route.query.type).filter((t) => oneOf(TYPES, t)),
    categoryIds: list(route.query.category).filter(isId),
    accountIds: list(route.query.account).filter(isId),
  }))

  const applyFilters = (next: ListFilters) =>
    setQuery({
      type: next.types,
      category: next.categoryIds,
      account: next.accountIds,
    })

  const filterCount = computed(
    () =>
      filters.value.types.length +
      filters.value.categoryIds.length +
      filters.value.accountIds.length
  )

  const page = computed({
    get: () => Math.max(1, Math.floor(Number(one(route.query.page))) || 1),
    set: (p: number) =>
      router.replace({
        query: { ...route.query, page: p > 1 ? String(p) : undefined },
      }),
  })

  const sorting = computed<SortingState>({
    get: () => {
      const [id, dir] = (one(route.query.sort) ?? '').split(':')
      return id && (TRANSACTION_SORT_COLUMNS as readonly string[]).includes(id)
        ? [{ id, desc: dir !== 'asc' }]
        : [DEFAULT_SORT]
    },
    set: (state) => {
      // the table cycles asc, desc, none: from the default desc, none means asc
      const current = sorting.value[0]
      const cleared =
        !state[0] &&
        current?.id === DEFAULT_SORT.id &&
        current.desc === DEFAULT_SORT.desc
      const s = cleared ? { id: DEFAULT_SORT.id, desc: false } : state[0]
      const isDefault =
        !s || (s.id === DEFAULT_SORT.id && s.desc === DEFAULT_SORT.desc)
      setQuery({
        sort: isDefault ? undefined : sortParam(s),
      })
    },
  })

  const search = ref(one(route.query.q) ?? '')
  const debouncedSearch = useDebounce(search)

  watch(debouncedSearch, (q) => setQuery({ q: q || undefined }))
  watch(
    () => one(route.query.q) ?? '',
    (q) => {
      if (q !== debouncedSearch.value) search.value = q
    }
  )

  const summaryQuery = computed(() => ({
    search: one(route.query.q),
    dateFrom: period.value.from,
    dateTo: period.value.to,
    types: filters.value.types,
    categoryIds: filters.value.categoryIds,
    accountIds: filters.value.accountIds,
  }))
  const apiQuery = computed(() => ({
    limit,
    page: page.value,
    sortBy: sorting.value[0]?.id,
    sortOrder: sorting.value[0]?.desc ? 'desc' : 'asc',
    ...summaryQuery.value,
  }))

  return {
    period,
    filters,
    applyFilters,
    filterCount,
    page,
    sorting,
    search,
    apiQuery,
    summaryQuery,
  }
}
