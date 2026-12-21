import type { TestProject } from 'vitest/node'
import { startTestServer } from '../server'

declare module 'vitest' {
  export interface ProvidedContext {
    baseUrl: string
    databaseUrl: string
  }
}

export default async function setup({ provide }: TestProject) {
  const server = await startTestServer('mymoney_test', 3123)
  provide('baseUrl', server.baseUrl)
  provide('databaseUrl', server.databaseUrl)
  return server.stop
}
