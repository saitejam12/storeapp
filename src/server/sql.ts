import { neon } from '@neondatabase/serverless'

// Raw Neon SQL client for analytics aggregation queries (server-only).
let _sql: ReturnType<typeof neon> | null = null
export function getSql() {
  if (!_sql) _sql = neon(process.env.DATABASE_URL!)
  return _sql
}

export const n = (v: unknown) => Number(v ?? 0)
