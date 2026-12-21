import { type ChildProcess, execSync, spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { fileURLToPath } from 'node:url'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { MIGRATIONS, quiet, recreateDatabase } from './db'

const ROOT = fileURLToPath(new URL('..', import.meta.url))

const waitForServer = async (url: string, server: ChildProcess) => {
  for (let i = 0; i < 100 && server.exitCode === null; i++) {
    try {
      await fetch(url)
      return
    } catch {
      await new Promise((resolve) => setTimeout(resolve, 300))
    }
  }
  throw new Error('The test server did not start')
}

export const startTestServer = async (database: string, port: number) => {
  const databaseUrl = await recreateDatabase(database)
  const sql = postgres(databaseUrl, quiet)
  await migrate(drizzle(sql), { migrationsFolder: MIGRATIONS })
  await sql.end()

  if (!process.env.TEST_SKIP_BUILD)
    execSync('pnpm build', { cwd: ROOT, stdio: 'inherit' })

  // run from .output: the server's dotenv must not find the project's .env
  const server = spawn(process.execPath, ['server/index.mjs'], {
    cwd: `${ROOT}.output`,
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      NUXT_SESSION_PASSWORD: randomBytes(32).toString('hex'),
      HOST: '127.0.0.1',
      PORT: String(port),
    },
    stdio: ['ignore', 'ignore', 'inherit'],
  })

  const baseUrl = `http://127.0.0.1:${port}`
  await waitForServer(baseUrl, server)
  return { baseUrl, databaseUrl, stop: () => server.kill() }
}
