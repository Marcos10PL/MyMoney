// ?range=all: the whole history instead of the default period
export const RANGE_ALL = 'all'

export const sortParam = (s: { id: string; desc: boolean }) =>
  `${s.id}:${s.desc ? 'desc' : 'asc'}`

export const transactionsLink = ({
  period,
  types,
  categoryId,
  accountId,
  sort,
  search,
}: {
  period?: Period | typeof RANGE_ALL
  types?: AppTransactionType[]
  categoryId?: string
  accountId?: string
  sort?: { id: TransactionsSortableColumns; desc: boolean }
  search?: string
} = {}) => ({
  path: LINKS.TRANSACTIONS,
  query: {
    range: period === RANGE_ALL ? RANGE_ALL : undefined,
    from: period !== RANGE_ALL ? period?.from : undefined,
    to: period !== RANGE_ALL ? period?.to : undefined,
    q: search,
    type: types,
    category: categoryId,
    account: accountId,
    sort: sort && sortParam(sort),
  },
})
