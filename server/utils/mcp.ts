import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js'
import type { UserSession } from '#auth-utils'
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js'
import { z } from 'zod'
import { transactionSchema, transactionShape } from '#shared/schemas'
import { idField } from '#shared/schemas/fields'
import {
  searchQuerySchema,
  transactionQueryFiltersSchema,
} from '~~/server/schema/query'
import type { TransactionsQuery } from '~~/server/schema/query'

const jsonResult = (data: unknown): CallToolResult => ({
  content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
})

const errorResult = (err: unknown): CallToolResult => ({
  isError: true,
  content: [
    { type: 'text', text: err instanceof Error ? err.message : String(err) },
  ],
})

const safely =
  <A extends unknown[]>(run: (...args: A) => Promise<unknown>) =>
  async (...args: A): Promise<CallToolResult> => {
    try {
      return jsonResult(await run(...args))
    } catch (err) {
      return errorResult(err)
    }
  }

const listTransactionsInputSchema = z.object({
  ...transactionQueryFiltersSchema.shape,
  ...searchQuerySchema.shape,
  limit: z.coerce.number().int().min(1).max(100).default(20),
})

const updateTransactionInputShape = {
  id: idField,
  ...transactionShape,
}

export const registerMcpTools = (
  server: McpServer,
  { id, role }: UserSession['user']
) => {
  const user = forUser(id, role)

  server.registerTool(
    'get_balance',
    {
      description:
        'Get account balances, net worth, debtors and top income/expense categories.',
    },
    safely(() => getDashboardStats(user))
  )

  server.registerTool(
    'list_accounts',
    {
      description:
        'List all accounts with their id, name, type and current balance. Use the id as accountId in add_transaction/update_transaction.',
    },
    safely(() => listAccounts(user))
  )

  server.registerTool(
    'list_categories',
    {
      description:
        'List all categories with their id, name and type. Use the id as categoryId in add_transaction/update_transaction.',
    },
    safely(() => listCategories(user))
  )

  server.registerTool(
    'list_transactions',
    {
      description:
        "List transactions with optional filters. Also returns income/expense sums for the filtered range - use dateFrom/dateTo for a monthly summary. Type adjustment is a balance correction with a signed amount (isOpening: the account's starting balance); it is not income or expense. account null: an investment trade from outside the app.",
      inputSchema: listTransactionsInputSchema,
    },
    safely(async (input) => {
      const query: TransactionsQuery = { page: 1, sortOrder: 'asc', ...input }
      const [list, summary] = await Promise.all([
        listTransactions(user, query),
        transactionsSummary(user, query),
      ])
      return { ...list, ...summary }
    })
  )

  server.registerTool(
    'add_transaction',
    {
      description:
        'Create a new transaction. Look up accountId/categoryId via list_accounts/list_categories first. categoryId is required for income and expense. accountId may be left out only for investment_buy/investment_sell made outside the app (no balance moves). Balance adjustments are made in the app, not here.',
      inputSchema: transactionShape,
    },
    safely(async (input) => {
      const body = transactionSchema.parse(input)
      await createTransaction(user, body)
      return { message: 'Transaction created successfully' }
    })
  )

  server.registerTool(
    'update_transaction',
    {
      description:
        'Update an existing transaction by id (full overwrite, same fields as add_transaction). Find the id via list_transactions first.',
      inputSchema: updateTransactionInputShape,
    },
    safely(async ({ id, ...input }) => {
      const body = transactionSchema.parse(input)
      await updateTransaction(user, id, body)
      return { message: 'Transaction updated successfully' }
    })
  )
}
