import { fileURLToPath } from 'node:url'
import { Hash } from '@adonisjs/hash'
import { Scrypt } from '@adonisjs/hash/drivers/scrypt'
import postgres from 'postgres'

export const MIGRATIONS = fileURLToPath(
  new URL('../server/db/migrations', import.meta.url)
)

const LOCAL = 'postgresql://postgres:postgres@localhost:54390/postgres'

// tests drop and create databases: never anything but a local server
const serverUrl = () => {
  const url = new URL(process.env.TEST_DATABASE_URL ?? LOCAL)
  if (!['localhost', '127.0.0.1'].includes(url.hostname))
    throw new Error('TEST_DATABASE_URL must point at a local Postgres')
  return url
}

export const quiet = { max: 1, onnotice: () => {} }

const admin = async (...statements: string[]) => {
  const sql = postgres(serverUrl().toString(), quiet)
  for (const statement of statements) await sql.unsafe(statement)
  await sql.end()
}

export const dropDatabase = (name: string) =>
  admin(`drop database if exists "${name}" with (force)`)

export const recreateDatabase = async (name: string) => {
  await admin(
    `drop database if exists "${name}" with (force)`,
    `create database "${name}"`
  )
  const url = serverUrl()
  url.pathname = `/${name}`
  return url.toString()
}

const hasher = new Hash(new Scrypt({}))
const hashes = new Map<string, Promise<string>>()

export const insertUser = async (
  sql: postgres.Sql,
  login: string,
  password: string
) => {
  if (!hashes.has(password)) hashes.set(password, hasher.make(password))
  const [user] = await sql<{ id: string }[]>`
    insert into users (login, password, role)
    values (${login}, ${await hashes.get(password)!}, 'admin')
    returning id`
  return user!.id
}
