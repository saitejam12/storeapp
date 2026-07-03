import { neon } from '@neondatabase/serverless'

import { getDatabaseConnectionString } from './lib/env'

let client: ReturnType<typeof neon>

export async function getClient() {
  try {
    const connectionString = getDatabaseConnectionString()
    if (!client) {
      client = await neon(connectionString)
    }
    return client
  } catch {
    return undefined
  }
}
