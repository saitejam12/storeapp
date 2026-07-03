/**
 * Seed demo auth users — one per role. Run: npm run db:seed-users
 * Credentials (demo):
 *   admin@peopleos.co    / admin123
 *   hr@peopleos.co       / hr123
 *   manager@peopleos.co  / manager123
 *   employee@peopleos.co / employee123
 */
import { config } from 'dotenv'
config({ path: ['.env.local', '.env'] })

import { scryptSync, randomBytes } from 'node:crypto'
import { neon } from '@neondatabase/serverless'

import { getDatabaseConnectionString } from '../lib/env'

function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

const sql = neon(getDatabaseConnectionString())

// pick representative employees for each role
const hrEmp = (await sql`select id, name from employees where department='HR' order by id limit 1`)[0]
const mgrEmp =
  (await sql`select id, name from employees where designation ilike '%Manager%' order by id limit 1`)[0] ??
  (await sql`select id, name from employees order by id limit 1`)[0]
const empEmp = (await sql`select id, name from employees where name='Ravi M.' limit 1`)[0]

const accounts = [
  { name: 'Aarav Admin', email: 'admin@peopleos.co', password: 'admin123', role: 'admin', employeeId: null },
  { name: hrEmp?.name ?? 'HR Lead', email: 'hr@peopleos.co', password: 'hr123', role: 'hr', employeeId: hrEmp?.id ?? null },
  { name: mgrEmp?.name ?? 'Team Manager', email: 'manager@peopleos.co', password: 'manager123', role: 'manager', employeeId: mgrEmp?.id ?? null },
  { name: empEmp?.name ?? 'Ravi M.', email: 'employee@peopleos.co', password: 'employee123', role: 'employee', employeeId: empEmp?.id ?? null },
]

await sql`delete from users`
for (const a of accounts) {
  await sql`insert into users (employee_id, name, email, password_hash, role)
    values (${a.employeeId}, ${a.name}, ${a.email}, ${hashPassword(a.password)}, ${a.role})`
  console.log(`+ ${a.role.padEnd(8)} ${a.email}  (employee_id: ${a.employeeId ?? '—'})`)
}

console.log('✅ Demo users seeded.')
process.exit(0)
