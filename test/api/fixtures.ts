import type { Api } from './client'

// an opening, as in the app: the new account's first reconcile
export const createAccount = async (
  api: Api,
  opening?: { balance: number; date: string }
) => {
  const res = await api.post('/api/accounts', { name: 'Konto', type: 'bank' })
  const id = res.data.id as string
  if (opening) await reconcile(api, id, opening.balance, opening.date)
  return id
}

export const createCategory = async (
  api: Api,
  type: 'income' | 'expense' = 'expense',
  name = `Kategoria ${type}`
) => {
  const res = await api.post('/api/categories', { name, type })
  return res.data.id as string
}

// an asset's POST returns no record
export const createAsset = async (api: Api, type = 'etf') => {
  await api.post('/api/investments/assets', { name: 'Aktywo', type })
  return (await api.get('/api/investments/assets')).data[0].id as string
}

const categorized =
  (type: 'income' | 'expense', name: string) =>
  (accountId: string, categoryId: string, amount: number, date: string) => ({
    name,
    type,
    amount,
    date,
    accountId,
    categoryId,
  })

export const expense = categorized('expense', 'Wydatek')
export const income = categorized('income', 'Pensja')

export const transfer = (
  accountId: string,
  toAccountId: string,
  amount: number,
  date: string
) => ({
  name: 'Przelew',
  type: 'transfer',
  amount,
  date,
  accountId,
  toAccountId,
})

// the account's balance at the end of the day
export const balanceOn = async (api: Api, accountId: string, date: string) =>
  (await api.get(`/api/accounts/${accountId}/balance?date=${date}`)).data
    .reconciled as number

export const balanceNow = async (api: Api, accountId: string) => {
  const res = await api.get('/api/accounts')
  return res.data.find((a: { id: string }) => a.id === accountId)
    .balance as number
}

export const reconcile = (
  api: Api,
  accountId: string,
  balance: number,
  date: string
) => api.post(`/api/accounts/${accountId}/reconcile`, { balance, date })

export const reconcilesOf = async (api: Api, accountId: string) => {
  const res = await api.get(
    `/api/transactions?accountIds=${accountId}&types=adjustment&limit=100&sortBy=date&sortOrder=asc`
  )
  return (res.data as { date: string; amount: string; isOpening: boolean }[])
    .filter((t) => !t.isOpening)
    .map((t) => [t.date, Number(t.amount)])
}
