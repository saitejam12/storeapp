import { createServerFn } from '@tanstack/react-start'
import { getSql, n } from './sql.ts'
import { getSessionUser } from './session.ts'

const todayIso = () => new Date().toISOString().slice(0, 10)

export const getPortal = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const me = await getSessionUser()
  if (!me) return null
  if (!me.employeeId) {
    return { hasProfile: false as const, name: me.name, role: me.role }
  }
  const empId = me.employeeId
  const emp = (await sql`select name, designation, department, location, leave_balance, status from employees where id=${empId}`)[0]

  const today = (await sql`select clock_in, clock_out, hours_worked, status from time_entries
    where employee_id=${empId} and day=${todayIso()} order by id desc limit 1`)[0] ?? null

  const pendingLeave = n((await sql`select count(*) c from leave_requests where employee_id=${empId} and status in ('pending','escalated')`)[0].c)
  const latestPayslip = (await sql`select period, net, status from payslips where employee_id=${empId} order by period desc limit 1`)[0] ?? null
  const expensePending = n((await sql`select coalesce(sum(amount),0) s from expenses where employee_id=${empId} and status in ('pending','approved')`)[0].s)
  const expenseReimbursed = n((await sql`select coalesce(sum(amount),0) s from expenses where employee_id=${empId} and status='reimbursed'`)[0].s)
  const announcements = (await sql`select title, category, created_at from announcements order by created_at desc limit 3`) as Array<any>

  return {
    hasProfile: true as const,
    name: me.name,
    role: me.role,
    employee: {
      designation: emp.designation,
      department: emp.department,
      location: emp.location,
      leaveBalance: Number(emp.leave_balance),
      status: emp.status,
    },
    today: today
      ? { clockIn: today.clock_in, clockOut: today.clock_out, hours: Number(today.hours_worked), status: today.status }
      : null,
    pendingLeave,
    latestPayslip: latestPayslip ? { period: latestPayslip.period, net: Number(latestPayslip.net), status: latestPayslip.status } : null,
    expensePending,
    expenseReimbursed,
    announcements: announcements.map((a) => ({ title: a.title, category: a.category, when: a.created_at })),
  }
})
