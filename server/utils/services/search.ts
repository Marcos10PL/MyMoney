import { eq, or } from 'drizzle-orm'
import { db } from '~~/server/db/conn'
import {
  accounts,
  assets,
  banks,
  categories,
  portfolios,
} from '~~/server/db/schema'

const LIMIT = 5

export const searchAll = async (
  user: UserScope,
  q: string
): Promise<SearchResults> => {
  const [accountRows, assetRows, portfolioRows, categoryRows, found] =
    await Promise.all([
      db
        .select({ id: accounts.id, name: accounts.name, bankName: banks.name })
        .from(accounts)
        .leftJoin(banks, eq(accounts.bankId, banks.id))
        .where(
          user.own(
            accounts,
            or(containsText(accounts.name, q), containsText(banks.name, q))
          )
        )
        .orderBy(accounts.name)
        .limit(LIMIT),
      db
        .select({ id: assets.id, name: assets.name, type: assets.type })
        .from(assets)
        .where(user.own(assets, containsText(assets.name, q)))
        .orderBy(assets.name)
        .limit(LIMIT),
      db
        .select({ id: portfolios.id, name: portfolios.name })
        .from(portfolios)
        .where(user.own(portfolios, containsText(portfolios.name, q)))
        .orderBy(portfolios.name)
        .limit(LIMIT),
      db
        .select({
          id: categories.id,
          name: categories.name,
          type: categories.type,
        })
        .from(categories)
        .where(user.own(categories, containsText(categories.name, q)))
        .orderBy(categories.name)
        .limit(LIMIT),
      listTransactions(user, {
        search: q,
        page: 1,
        limit: LIMIT,
        sortBy: 'date',
        sortOrder: 'desc',
      }),
    ])

  return {
    accounts: accountRows,
    assets: assetRows,
    portfolios: portfolioRows,
    categories: categoryRows,
    transactions: found.data,
    transactionsTotal: found.pagination.total,
  }
}
