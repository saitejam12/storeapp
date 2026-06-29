// Server-only session helpers. This module touches `db` + `useSession`, so it
// must only ever be referenced from inside server-fn handlers (never at the top
// level of a client component) — otherwise it leaks into the client bundle.
import { useSession } from '@tanstack/react-start/server'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index'
import { users } from '#/db/schema'
import type { Role } from '#/lib/roles'

export type SessionData = { userId?: number }
export type SessionUser = {
  id: number
  name: string
  email: string
  role: Role
  employeeId: number | null
}

const SECRET =
  process.env.SESSION_SECRET ??
  'peopleos_dev_session_secret_change_me_0123456789'

export function getAppSession() {
  return useSession<SessionData>({ name: 'peopleos_session', password: SECRET })
}

export async function getSessionUser(): Promise<SessionUser | null> {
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
}
