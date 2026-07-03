/** Build a reporting hierarchy: managerId per employee. Run: npm run db:org */
import { config } from 'dotenv'
config({ path: ['.env.local', '.env'] })

import { neon } from '@neondatabase/serverless'
import { getDatabaseConnectionString } from '../lib/env'

const sql = neon(getDatabaseConnectionString())

const emps = (await sql`
  select id, name, department, designation, performance_rating
  from employees where status <> 'exited' order by id`) as Array<any>

const isManager = (d: string) =>
  /manager|lead|head|director|principal|staff/i.test(d)

const byDept: Record<string, Array<any>> = {}
for (const e of emps) (byDept[e.department] ??= []).push(e)

const updates: Array<{ id: number; managerId: number | null }> = []

for (const [, list] of Object.entries(byDept)) {
  let managers = list.filter((e) => isManager(e.designation))
  // ensure at least one manager: promote the highest performer
  if (managers.length === 0) {
    const top = [...list].sort((a, b) => Number(b.performance_rating) - Number(a.performance_rating))[0]
    managers = [top]
  }
  // department head = most senior manager (highest rating)
  const head = [...managers].sort((a, b) => Number(b.performance_rating) - Number(a.performance_rating))[0]
  updates.push({ id: head.id, managerId: null }) // roots of the tree

  const otherManagers = managers.filter((m) => m.id !== head.id)
  for (const m of otherManagers) updates.push({ id: m.id, managerId: head.id })

  // individual contributors round-robin across managers (head included if alone)
  const pool = otherManagers.length ? otherManagers : [head]
  const ics = list.filter((e) => !managers.some((m) => m.id === e.id))
  ics.forEach((e, i) => updates.push({ id: e.id, managerId: pool[i % pool.length].id }))
}

// reset then apply
await sql`update employees set manager_id = null`
for (const u of updates) {
  await sql`update employees set manager_id = ${u.managerId} where id = ${u.id}`
}

const heads = updates.filter((u) => u.managerId === null).length
const withMgr = updates.filter((u) => u.managerId !== null).length
console.log(`✅ Hierarchy set: ${heads} department heads, ${withMgr} reporting employees.`)
process.exit(0)
