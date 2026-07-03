import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { getDatabaseConnectionString } from './env'

describe('getDatabaseConnectionString', () => {
  const originalDatabaseUrl = process.env.DATABASE_URL
  const originalNeonDatabaseUrl = process.env.NEON_DATABASE_URL

  beforeEach(() => {
    delete process.env.DATABASE_URL
    delete process.env.NEON_DATABASE_URL
  })

  afterEach(() => {
    if (originalDatabaseUrl === undefined) {
      delete process.env.DATABASE_URL
    } else {
      process.env.DATABASE_URL = originalDatabaseUrl
    }

    if (originalNeonDatabaseUrl === undefined) {
      delete process.env.NEON_DATABASE_URL
    } else {
      process.env.NEON_DATABASE_URL = originalNeonDatabaseUrl
    }
  })

  it('prefers DATABASE_URL when it is available', () => {
    process.env.DATABASE_URL = 'postgresql://example.local/db'

    expect(getDatabaseConnectionString()).toBe('postgresql://example.local/db')
  })

  it('falls back to NEON_DATABASE_URL when DATABASE_URL is missing', () => {
    process.env.NEON_DATABASE_URL = 'postgresql://fallback.local/db'

    expect(getDatabaseConnectionString()).toBe('postgresql://fallback.local/db')
  })

  it('throws a helpful error when no database connection string is configured', () => {
    expect(() => getDatabaseConnectionString()).toThrow(/DATABASE_URL/i)
  })
})
