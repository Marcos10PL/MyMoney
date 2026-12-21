import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import postgres from 'postgres'
import { drizzle } from 'drizzle-orm/postgres-js'
import { migrate } from 'drizzle-orm/postgres-js/migrator'
import { describe, expect, it } from 'vitest'
import { dropDatabase, MIGRATIONS, quiet, recreateDatabase } from '../db'

type Journal = { entries: { idx: number; tag: string }[] }

const journalPath = (dir: string) => join(dir, 'meta', '_journal.json')
const journal: Journal = JSON.parse(
  readFileSync(journalPath(MIGRATIONS), 'utf8')
)

const migrationsUpTo = (last: number) => {
  const dir = mkdtempSync(join(tmpdir(), 'migrations-'))
  cpSync(MIGRATIONS, dir, { recursive: true })
  const entries = journal.entries.filter((e) => e.idx <= last)
  writeFileSync(journalPath(dir), JSON.stringify({ ...journal, entries }))
  return dir
}

describe('migrations', () => {
  it.concurrent.each(
    journal.entries.slice(0, -1).map((e) => [e.tag, e.idx] as const)
  )('bring a database on %s to the latest in one run', async (_, idx) => {
    const sql = postgres(await recreateDatabase(`mymoney_from_${idx}`), quiet)
    const dir = migrationsUpTo(idx)
    try {
      await migrate(drizzle(sql), { migrationsFolder: dir })
      await migrate(drizzle(sql), { migrationsFolder: MIGRATIONS })
      const [last] = await sql`
          select count(*)::int as n from drizzle.__drizzle_migrations`
      expect(last?.n).toBe(journal.entries.length)
    } finally {
      await sql.end()
      rmSync(dir, { recursive: true })
      await dropDatabase(`mymoney_from_${idx}`)
    }
  })
})
