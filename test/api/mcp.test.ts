import { randomBytes } from 'node:crypto'
import { describe, expect, inject, it } from 'vitest'
import { hashMcpToken } from '../../server/utils/mcp-token'
import { createUser, sql } from './client'
import { balanceNow, createAccount, createCategory } from './fixtures'

const grantToken = async (userId: string) => {
  const token = randomBytes(32).toString('hex')
  await sql`update users set mcp_token_hash = ${hashMcpToken(token)} where id = ${userId}`
  return token
}

const callTool = async (
  token: string | undefined,
  name: string,
  args: object = {}
) => {
  const res = await fetch(`${inject('baseUrl')}/api/mcp`, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      accept: 'application/json, text/event-stream',
      ...(token ? { authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name, arguments: args },
    }),
  })
  const text = await res.text()
  const json = text.startsWith('{')
    ? JSON.parse(text)
    : JSON.parse(
        text
          .split('\n')
          .find((l) => l.startsWith('data: '))!
          .slice(6)
      )
  const content = json.result?.content?.[0]?.text
  return {
    status: res.status,
    isError: json.result?.isError ?? false,
    // a failed tool answers with its error code as plain text
    data:
      content?.startsWith('[') || content?.startsWith('{')
        ? JSON.parse(content)
        : content,
  }
}

describe('MCP', () => {
  it('refuses a call without a valid token', async () => {
    expect((await callTool(undefined, 'list_accounts')).status).toBe(401)
    expect((await callTool('nope', 'list_accounts')).status).toBe(401)
  })

  it("acts as the token's user, and only on their data", async () => {
    const { id, api } = await createUser()
    const other = await createUser()
    await createAccount(other.api)
    const account = await createAccount(api, {
      balance: 100,
      date: '2026-01-01',
    })
    const category = await createCategory(api)
    const token = await grantToken(id)

    const listed = await callTool(token, 'list_accounts')
    expect(listed.data.map((a: { id: string }) => a.id)).toEqual([account])

    const added = await callTool(token, 'add_transaction', {
      name: 'Kawa',
      type: 'expense',
      amount: 12.5,
      date: '2026-02-01',
      accountId: account,
      categoryId: category,
    })
    expect(added.isError).toBe(false)
    expect(await balanceNow(api, account)).toBe(87.5)
  })

  it("refuses booking onto another user's account", async () => {
    const { id, api } = await createUser()
    const other = await createUser()
    const foreign = await createAccount(other.api)
    const category = await createCategory(api)

    const res = await callTool(await grantToken(id), 'add_transaction', {
      name: 'Kawa',
      type: 'expense',
      amount: 1,
      date: '2026-02-01',
      accountId: foreign,
      categoryId: category,
    })
    expect([res.isError, res.data]).toEqual([true, 'ACCOUNT_NOT_FOUND'])
    expect(await balanceNow(other.api, foreign)).toBe(0)
  })
})
