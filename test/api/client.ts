import { randomUUID } from 'node:crypto'
import postgres from 'postgres'
import { afterAll, inject } from 'vitest'
import { insertUser, quiet } from '../db'

export const sql = postgres(inject('databaseUrl'), { ...quiet, max: 2 })
afterAll(() => sql.end())

const PASSWORD = 'test-password'

type Response = {
  status: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  data: any
  code?: string
}

export const apiClient = () => {
  let cookie = ''
  const request = async (
    method: string,
    path: string,
    body?: unknown
  ): Promise<Response> => {
    const res = await fetch(inject('baseUrl') + path, {
      method,
      headers: { 'content-type': 'application/json', cookie },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const setCookie = res.headers.get('set-cookie')
    if (setCookie) cookie = setCookie.split(';')[0]!
    const json = await res.json().catch(() => null)
    return { status: res.status, data: json?.data, code: json?.data?.code }
  }
  return {
    request,
    get: (path: string) => request('GET', path),
    post: (path: string, body?: unknown) => request('POST', path, body),
    put: (path: string, body?: unknown) => request('PUT', path, body),
    patch: (path: string, body?: unknown) => request('PATCH', path, body),
    delete: (path: string) => request('DELETE', path),
  }
}

export type Api = ReturnType<typeof apiClient>

// a user per test: tests share the database, not their data
export const createUser = async () => {
  const login = `user-${randomUUID()}`
  const id = await insertUser(sql, login, PASSWORD)
  const api = apiClient()
  const res = await api.post('/api/auth/login', { login, password: PASSWORD })
  if (res.status !== 200) throw new Error(`login failed: ${res.status}`)
  return { id, api }
}
