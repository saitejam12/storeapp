import { neon } from '@neondatabase/serverless'

import { getDatabaseConnectionString } from '../lib/env'

// Raw Neon SQL client for analytics aggregation queries (server-only).
let _sql: ReturnType<typeof neon> | null = null
export function getSql() {
  if (!_sql) _sql = neon(getDatabaseConnectionString())
  return _sql
}

export const n = (v: unknown) => Number(v ?? 0)
