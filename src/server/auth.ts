import { createServerFn } from '@tanstack/react-start'
import { useSession } from '@tanstack/react-start/server'
import { scryptSync, randomBytes, timingSafeEqual } from 'node:crypto'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index'
import { users, employees } from '#/db/schema'
import type { Role } from '#/lib/roles'

export type { Role } from '#/lib/roles'
export type SessionUser = {
  id: number
  name: string
  email: string
  role: Role
  employeeId: number | null
}

type SessionData = { userId?: number }

const SECRET =
  process.env.SESSION_SECRET ??
  'peopleos_dev_session_secret_change_me_0123456789'

function getAppSession() {
  return useSession<SessionData>({ name: 'peopleos_session', password: SECRET })
}

// ---- password hashing (scrypt, no external deps) ----
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':')
  if (!salt || !hash) return false
  const hashBuf = Buffer.from(hash, 'hex')
  const test = scryptSync(password, salt, 64)
  return hashBuf.length === test.length && timingSafeEqual(hashBuf, test)
}

// ---- server functions ----
export const login = createServerFn({ method: 'POST' })
  .validator((d: { email: string; password: string }) => d)
  .handler(async ({ data }) => {
    const email = data.email.trim().toLowerCase()
    const row = (await db.select().from(users).where(eq(users.email, email)))[0]
    if (!row || !verifyPassword(data.password, row.passwordHash)) {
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
  async (): Promise<SessionUser | null> => {
    const session = await getAppSession()
    const userId = session.data.userId
    if (!userId) return null
    const row = (await db.select().from(users).where(eq(users.id, userId)))[0]
    if (!row) return null
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as Role,
      employeeId: row.employeeId,
    }
  },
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
