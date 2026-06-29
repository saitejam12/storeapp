import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index'
import { payrollRuns, payslips } from '#/db/schema'
import { getSql, n } from './sql.ts'
import { getSessionUser } from './session.ts'

const currentPeriod = () => new Date().toISOString().slice(0, 7) // YYYY-MM

export const getPayroll = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const me = await getSessionUser()

  const runs = (await sql`select period, status, employee_count, gross_total, deduction_total, reimbursement_total, net_total, processed_at
    from payroll_runs order by period desc limit 12`) as Array<any>

  const orgMonthly = n((await sql`select coalesce(sum(net_pay),0) s from employees where status <> 'exited'`)[0].s)
  const empCount = n((await sql`select count(*) c from employees where status <> 'exited'`)[0].c)
  const pendingReimb = n((await sql`select coalesce(sum(amount),0) s from expenses where status='approved'`)[0].s)

  let myPayslips: Array<any> = []
  if (me?.employeeId) {
    myPayslips = (await sql`select period, gross, deductions, reimbursements, net, status
      from payslips where employee_id=${me.employeeId} order by period desc limit 6`) as Array<any>
  }

  return {
    canRun: !!me && ['hr', 'admin'].includes(me.role),
    currentPeriod: currentPeriod(),
    orgMonthlyL: Math.round((orgMonthly / 100000) * 10) / 10,
    empCount,
    pendingReimb,
    runs: runs.map((r) => ({
      period: r.period,
      status: r.status,
      employees: n(r.employee_count),
      grossL: Math.round((n(r.gross_total) / 100000) * 10) / 10,
      netL: Math.round((n(r.net_total) / 100000) * 10) / 10,
      reimbursement: n(r.reimbursement_total),
      processedAt: r.processed_at,
    })),
    myPayslips: myPayslips.map((p) => ({
      period: p.period,
      gross: Number(p.gross),
      deductions: Number(p.deductions),
      reimbursements: Number(p.reimbursements),
      net: Number(p.net),
      status: p.status,
    })),
  }
})

export const runPayroll = createServerFn({ method: 'POST' })
  .validator((d: { period: string }) => d)
  .handler(async ({ data }) => {
    const sql = getSql()
    const me = await getSessionUser()
    if (!me || !['hr', 'admin'].includes(me.role)) {
      return { ok: false as const, error: 'Only HR/Admin can run payroll' }
    }
    const period = data.period || currentPeriod()

    const emps = (await sql`select id, name, department, ctc, net_pay from employees where status <> 'exited'`) as Array<any>
    // approved (not yet reimbursed) expenses roll into this payroll run -> cascade
    const expRows = (await sql`select employee_id, coalesce(sum(amount),0) s from expenses where status='approved' group by employee_id`) as Array<any>
    const reimbByEmp: Record<number, number> = {}
    for (const r of expRows) reimbByEmp[n(r.employee_id)] = n(r.s)

    // replace any existing run for the period
    const existing = (await sql`select id from payroll_runs where period=${period}`)[0]
    if (existing) {
      await sql`delete from payslips where run_id=${existing.id}`
      await sql`delete from payroll_runs where id=${existing.id}`
    }

    const run = (await db.insert(payrollRuns).values({ period, status: 'processed', employeeCount: emps.length }).returning())[0]

    let gT = 0, dT = 0, rT = 0, nT = 0
    const slips = emps.map((e) => {
      const gross = Math.round(Number(e.ctc) / 12)
      const net = Number(e.net_pay)
      const reimb = reimbByEmp[e.id] ?? 0
      const deductions = Math.max(0, gross - net)
      const netFinal = net + reimb
      gT += gross; dT += deductions; rT += reimb; nT += netFinal
      return {
        runId: run.id,
        employeeId: e.id,
        employeeName: e.name,
        department: e.department,
        period,
        gross: String(gross),
        deductions: String(deductions),
        lopDays: '0',
        reimbursements: String(reimb),
        net: String(netFinal),
        status: 'paid',
      }
    })
    // bulk insert payslips in chunks
    for (let i = 0; i < slips.length; i += 200) {
      await db.insert(payslips).values(slips.slice(i, i + 200))
    }
    await db
      .update(payrollRuns)
      .set({
        grossTotal: String(gT),
        deductionTotal: String(dT),
        reimbursementTotal: String(rT),
        netTotal: String(nT),
      })
      .where(eq(payrollRuns.id, run.id))

    // cascade: approved expenses are now paid out via payroll
    await sql`update expenses set status='reimbursed' where status='approved'`

    return { ok: true as const, employees: emps.length, reimbursed: rT }
  })
