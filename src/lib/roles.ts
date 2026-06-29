// Client-safe role helpers (no server-only imports).
export type Role = 'employee' | 'manager' | 'hr' | 'admin'

export const ROLE_LABEL: Record<Role, string> = {
  employee: 'Employee',
  manager: 'Manager',
  hr: 'HR',
  admin: 'Admin',
}

export function canAccess(role: Role | undefined, allowed: Array<Role>): boolean {
  return !!role && allowed.includes(role)
}

export function landingFor(role: Role): string {
  switch (role) {
    case 'admin':
    case 'hr':
      return '/'
    case 'manager':
      return '/directory'
    default:
      return '/portal'
  }
}
