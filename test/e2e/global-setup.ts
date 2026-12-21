import postgres from 'postgres'
import { insertUser, quiet } from '../db'
import { startTestServer } from '../server'
import { E2E_PORT, E2E_USER } from './user'

export default async function setup() {
  const server = await startTestServer('mymoney_e2e', E2E_PORT)
  const sql = postgres(server.databaseUrl, quiet)
  await insertUser(sql, E2E_USER.login, E2E_USER.password)
  await sql.end()
  return server.stop
}
