import { createServerFn } from '@tanstack/react-start'
import { getSql, n } from './sql.ts'
import { getSessionUser } from './session.ts'

export const getLeave = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const me = await getSessionUser()
  const empId = me?.employeeId ?? null
  const canApprove = !!me && ['manager', 'hr', 'admin'].includes(me.role)

  let balance = 0
  let used = 0
  let myRequests: Array<any> = []
  if (empId) {
    const emp = (await sql`select leave_balance from employees where id = ${empId}`)[0]
    balance = Number(emp?.leave_balance ?? 0)
    used = n((await sql`select coalesce(sum(days),0) s from leave_requests where employee_id=${empId} and status='approved'`)[0].s)
    myRequests = (await sql`select id, type, days, start_date, reason, status, created_at
      from leave_requests where employee_id=${empId} order by created_at desc limit 10`) as Array<any>
  }

  let pending: Array<any> = []
  if (canApprove) {
    pending = (await sql`select id, employee_name, department, type, days, start_date, reason, status
      from leave_requests where status in ('pending','escalated') order by created_at limit 30`) as Array<any>
  }

  return {
    hasProfile: !!empId,
    canApprove,
    balance,
    used,
    entitled: 15,
    myRequests: myRequests.map((r) => ({
      id: r.id,
      type: r.type,
      days: Number(r.days),
      startDate: r.start_date,
      reason: r.reason,
      status: r.status,
    })),
    pending: pending.map((r) => ({
      id: r.id,
      name: r.employee_name,
      department: r.department,
      type: r.type,
      days: Number(r.days),
      startDate: r.start_date,
      reason: r.reason,
      status: r.status,
    })),
  }
})

export const applyLeave = createServerFn({ method: 'POST' })
  .validator((d: { type: string; startDate: string; days: number; reason: string }) => d)
  .handler(async ({ data }) => {
    const sql = getSql()
    const me = await getSessionUser()
    if (!me?.employeeId) return { ok: false as const, error: 'No employee profile linked' }
    if (!data.startDate || !data.days) return { ok: false as const, error: 'Pick a date and number of days' }
    const emp = (await sql`select name, department from employees where id=${me.employeeId}`)[0]
    await sql`insert into leave_requests (employee_id, employee_name, department, type, days, start_date, reason, status)
      values (${me.employeeId}, ${emp.name}, ${emp.department}, ${data.type}, ${data.days}, ${data.startDate}, ${data.reason || null}, 'pending')`
    return { ok: true as const }
  })

export const decideLeave = createServerFn({ method: 'POST' })
  .validator((d: { id: number; approve: boolean }) => d)
  .handler(async ({ data }) => {
    const sql = getSql()
    const me = await getSessionUser()
    if (!me || !['manager', 'hr', 'admin'].includes(me.role)) {
      return { ok: false as const, error: 'Not authorised to approve leave' }
    }
    const req = (await sql`select id, employee_id, days, status from leave_requests where id=${data.id}`)[0]
    if (!req) return { ok: false as const, error: 'Request not found' }
    if (!['pending', 'escalated'].includes(req.status)) {
      return { ok: false as const, error: 'Already decided' }
    }
    if (data.approve) {
      await sql`update leave_requests set status='approved' where id=${data.id}`
      // cascade: decrement leave balance (not below 0)
      if (req.employee_id) {
        await sql`update employees
          set leave_balance = greatest(0, leave_balance - ${Number(req.days)})
          where id = ${req.employee_id}`
      }
    } else {
      await sql`update leave_requests set status='rejected' where id=${data.id}`
    }
    return { ok: true as const }
  })
