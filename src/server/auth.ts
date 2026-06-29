import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index'
import { users, employees } from '#/db/schema'
import { getAppSession, getSessionUser } from './session.ts'
import type { SessionUser } from './session.ts'
import type { Role } from '#/lib/roles'

export type { Role } from '#/lib/roles'
export type { SessionUser } from './session.ts'

// ---- server functions ----
export const login = createServerFn({ method: 'POST' })
  .validator((d: { email: string; password: string }) => d)
  .handler(async ({ data }) => {
    // node:crypto imported lazily so it stays out of the client bundle
    const { scryptSync, timingSafeEqual } = await import('node:crypto')
    const verify = (password: string, stored: string) => {
      const [salt, hash] = stored.split(':')
      if (!salt || !hash) return false
      const hashBuf = Buffer.from(hash, 'hex')
      const test = scryptSync(password, salt, 64)
      return hashBuf.length === test.length && timingSafeEqual(hashBuf, test)
    }
    const email = data.email.trim().toLowerCase()
    const row = (await db.select().from(users).where(eq(users.email, email)))[0]
    if (!row || !verify(data.password, row.passwordHash)) {
      return { ok: false as const, error: 'Invalid email or password' }
    }
    const session = await getAppSession()
    await session.update({ userId: row.id })
    return {
      ok: true as const,
      user: {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role as Role,
        employeeId: row.employeeId,
      },
    }
  })

export const logout = createServerFn({ method: 'POST' }).handler(async () => {
  const session = await getAppSession()
  await session.clear()
  return { ok: true as const }
})

export const getCurrentUser = createServerFn({ method: 'GET' }).handler(
  async (): Promise<SessionUser | null> => getSessionUser(),
)

// fetch the logged-in user's employee record (self-service)
export const getMyProfile = createServerFn({ method: 'GET' }).handler(async () => {
  const session = await getAppSession()
  const userId = session.data.userId
  if (!userId) return null
  const u = (await db.select().from(users).where(eq(users.id, userId)))[0]
  if (!u?.employeeId) return { user: u ?? null, employee: null }
  const emp = (await db.select().from(employees).where(eq(employees.id, u.employeeId)))[0]
  return { user: u, employee: emp ?? null }
})
