import { createServerFn } from '@tanstack/react-start'
import { getSql, n } from './sql.ts'
import { getSessionUser } from './session.ts'

export const getExpenses = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const me = await getSessionUser()
  const empId = me?.employeeId ?? null
  const canApprove = !!me && ['manager', 'hr', 'admin'].includes(me.role)
  const canReimburse = !!me && ['hr', 'admin'].includes(me.role)

  let mine: Array<any> = []
  if (empId) {
    mine = (await sql`select id, category, amount, spent_on, description, status, created_at
      from expenses where employee_id=${empId} order by created_at desc limit 12`) as Array<any>
  }
  const myReimbursed = empId
    ? n((await sql`select coalesce(sum(amount),0) s from expenses where employee_id=${empId} and status='reimbursed'`)[0].s)
    : 0
  const myPending = empId
    ? n((await sql`select coalesce(sum(amount),0) s from expenses where employee_id=${empId} and status in ('pending','approved')`)[0].s)
    : 0

  let queue: Array<any> = []
  if (canApprove) {
    // pending = needs approval; approved = awaiting reimbursement
    queue = (await sql`select id, employee_name, department, category, amount, spent_on, description, status
      from expenses where status in ('pending','approved') order by created_at limit 40`) as Array<any>
  }
  const orgPending = n((await sql`select coalesce(sum(amount),0) s from expenses where status='pending'`)[0].s)

  return {
    hasProfile: !!empId,
    canApprove,
    canReimburse,
    mine: mine.map((r) => ({
      id: r.id, category: r.category, amount: Number(r.amount),
      spentOn: r.spent_on, description: r.description, status: r.status,
    })),
    myReimbursed, myPending,
    queue: queue.map((r) => ({
      id: r.id, name: r.employee_name, department: r.department, category: r.category,
      amount: Number(r.amount), spentOn: r.spent_on, description: r.description, status: r.status,
    })),
    orgPending,
  }
})

export const submitExpense = createServerFn({ method: 'POST' })
  .validator((d: { category: string; amount: number; spentOn: string; description: string }) => d)
  .handler(async ({ data }) => {
    const sql = getSql()
    const me = await getSessionUser()
    if (!me?.employeeId) return { ok: false as const, error: 'No employee profile linked' }
    if (!data.amount || data.amount <= 0) return { ok: false as const, error: 'Enter a valid amount' }
    const emp = (await sql`select name, department from employees where id=${me.employeeId}`)[0]
    await sql`insert into expenses (employee_id, employee_name, department, category, amount, spent_on, description, status)
      values (${me.employeeId}, ${emp.name}, ${emp.department}, ${data.category}, ${data.amount}, ${data.spentOn || new Date().toISOString().slice(0,10)}, ${data.description || ''}, 'pending')`
    return { ok: true as const }
  })

export const decideExpense = createServerFn({ method: 'POST' })
  .validator((d: { id: number; action: 'approve' | 'reject' | 'reimburse' }) => d)
  .handler(async ({ data }) => {
    const sql = getSql()
    const me = await getSessionUser()
    if (!me) return { ok: false as const, error: 'Not authorised' }
    const roleOk =
      data.action === 'reimburse'
        ? ['hr', 'admin'].includes(me.role)
        : ['manager', 'hr', 'admin'].includes(me.role)
    if (!roleOk) return { ok: false as const, error: 'Not authorised for this action' }
    const next = data.action === 'approve' ? 'approved' : data.action === 'reject' ? 'rejected' : 'reimbursed'
    await sql`update expenses set status=${next} where id=${data.id}`
    return { ok: true as const }
  })
