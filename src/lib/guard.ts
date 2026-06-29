import { redirect } from '@tanstack/react-router'
import { canAccess, landingFor } from './roles'
import type { Role } from './roles'

/** Use inside a route beforeLoad: requireRole(context.user, ['hr','admin']) */
export function requireRole(
  user: { role: Role } | null | undefined,
  allowed: Array<Role>,
) {
  if (!user) throw redirect({ to: '/login' })
  if (!canAccess(user.role, allowed)) throw redirect({ to: landingFor(user.role) })
}
