/** Seed operational data: time entries, expenses, onboarding, a past payroll run. */
import { config } from 'dotenv'
config({ path: ['.env.local', '.env'] })

import { faker } from '@faker-js/faker'
import { eq } from 'drizzle-orm'
const { db } = await import('./index.ts')
const s = await import('./schema.ts')

faker.seed(909090)
const TODAY = '2026-06-29'
const pick = <T>(a: ReadonlyArray<T>) => a[Math.floor(Math.random() * a.length)]

const emps = await db.select().from(s.employees)
const active = emps.filter((e) => e.status !== 'exited')
// demo-linked employees we leave un-clocked so those accounts can clock in live
const DEMO_IDS = new Set([2, 6, 9])

// ---- clear ops tables ----
await db.delete(s.payslips)
await db.delete(s.payrollRuns)
await db.delete(s.onboardingTasks)
await db.delete(s.onboardings)
await db.delete(s.expenses)
await db.delete(s.timeEntries)

// ---- time entries: today ----
const timeRows: Array<any> = []
for (const e of active) {
  if (DEMO_IDS.has(e.id)) continue
  if (Math.random() < 0.12) continue // ~12% not clocked in
  const inH = 8 + Math.floor(Math.random() * 2)
  const inM = Math.floor(Math.random() * 59)
  const clockIn = new Date(`${TODAY}T${String(inH).padStart(2, '0')}:${String(inM).padStart(2, '0')}:00`)
  const completed = Math.random() < 0.7
  let clockOut: Date | null = null
  let hours = 0
  if (completed) {
    hours = Math.round((8 + Math.random() * 1.5) * 100) / 100
    clockOut = new Date(clockIn.getTime() + hours * 3600000)
  }
  timeRows.push({
    employeeId: e.id,
    employeeName: e.name,
    department: e.department,
    day: TODAY,
    clockIn,
    clockOut,
    hoursWorked: String(hours),
    status: completed ? 'completed' : 'active',
  })
}
// past 5 days for the demo employee (id 6) so their timesheet is populated
const demoEmp = emps.find((e) => e.id === 6)
if (demoEmp) {
  for (let i = 1; i <= 5; i++) {
    const day = new Date(TODAY)
    day.setDate(day.getDate() - i)
    const ci = new Date(`${day.toISOString().slice(0, 10)}T09:10:00`)
    const hrs = Math.round((8 + Math.random()) * 100) / 100
    timeRows.push({
      employeeId: demoEmp.id, employeeName: demoEmp.name, department: demoEmp.department,
      day: day.toISOString().slice(0, 10), clockIn: ci, clockOut: new Date(ci.getTime() + hrs * 3600000),
      hoursWorked: String(hrs), status: 'completed',
    })
  }
}
for (let i = 0; i < timeRows.length; i += 200) await db.insert(s.timeEntries).values(timeRows.slice(i, i + 200))

// ---- expenses ----
const cats = ['travel', 'food', 'software', 'equipment', 'training', 'other']
const statuses = ['pending', 'pending', 'approved', 'approved', 'reimbursed', 'rejected']
const descs = ['Client visit cab fare', 'Team lunch', 'JetBrains license', 'Monitor', 'Online course', 'Conference ticket', 'Hotel stay']
const expRows: Array<any> = []
for (let i = 0; i < 32; i++) {
  const e = pick(active)
  const d = new Date(TODAY)
  d.setDate(d.getDate() - faker.number.int({ min: 1, max: 45 }))
  expRows.push({
    employeeId: e.id, employeeName: e.name, department: e.department,
    category: pick(cats), amount: String(faker.number.int({ min: 800, max: 45000 })),
    spentOn: d.toISOString().slice(0, 10), description: pick(descs), status: pick(statuses),
  })
}
// a few claims for the demo employee
if (demoEmp) {
  expRows.push(
    { employeeId: demoEmp.id, employeeName: demoEmp.name, department: demoEmp.department, category: 'travel', amount: '3200', spentOn: '2026-06-20', description: 'Airport cab', status: 'reimbursed' },
    { employeeId: demoEmp.id, employeeName: demoEmp.name, department: demoEmp.department, category: 'software', amount: '1500', spentOn: '2026-06-25', description: 'Design tool', status: 'pending' },
  )
}
await db.insert(s.expenses).values(expRows)

// ---- onboarding journeys (the new joiners) ----
const TASK_TEMPLATE = [
  { task: 'Submit ID & address proof', category: 'docs' },
  { task: 'Sign offer letter', category: 'docs' },
  { task: 'Submit bank & PF details', category: 'docs' },
  { task: 'Provision laptop', category: 'it' },
  { task: 'Create email & accounts', category: 'it' },
  { task: 'Grant system access', category: 'it' },
  { task: 'Team introduction', category: 'orientation' },
  { task: 'Office tour & buddy assigned', category: 'orientation' },
  { task: 'POSH training', category: 'compliance' },
  { task: 'Sign code of conduct', category: 'compliance' },
]
const newHires = [
  { candidateName: 'Nisha Verma', role: 'Software Engineer', department: 'Engineering' },
  { candidateName: 'Rahul Mehta', role: 'Account Executive', department: 'Sales' },
  { candidateName: 'Ayesha Khan', role: 'Product Designer', department: 'Product' },
  { candidateName: 'Vikram Singh', role: 'Financial Analyst', department: 'Finance' },
]
for (const h of newHires) {
  const start = new Date(TODAY)
  start.setDate(start.getDate() + faker.number.int({ min: -10, max: 14 }))
  const onb = (await db.insert(s.onboardings).values({
    candidateName: h.candidateName,
    email: h.candidateName.toLowerCase().replace(/\s+/g, '.') + '@peopleos.co',
    role: h.role, department: h.department,
    startDate: start.toISOString().slice(0, 10),
    status: 'in_progress', progress: 0,
  }).returning())[0]
  const doneCount = faker.number.int({ min: 2, max: 7 })
  const tasks = TASK_TEMPLATE.map((t, i) => ({ onboardingId: onb.id, task: t.task, category: t.category, done: i < doneCount, sortOrder: i }))
  await db.insert(s.onboardingTasks).values(tasks)
  const progress = Math.round((doneCount / TASK_TEMPLATE.length) * 100)
  await db.update(s.onboardings).set({ progress }).where(eq(s.onboardings.id, onb.id))
}

// ---- a processed payroll run for last month ----
const period = '2026-05'
const run = (await db.insert(s.payrollRuns).values({ period, status: 'processed', employeeCount: active.length }).returning())[0]
let gT = 0, dT = 0, nT = 0
const slips = active.map((e) => {
  const gross = Math.round(Number(e.ctc) / 12)
  const net = Number(e.netPay)
  const ded = Math.max(0, gross - net)
  gT += gross; dT += ded; nT += net
  return { runId: run.id, employeeId: e.id, employeeName: e.name, department: e.department, period, gross: String(gross), deductions: String(ded), lopDays: '0', reimbursements: '0', net: String(net), status: 'paid' }
})
for (let i = 0; i < slips.length; i += 200) await db.insert(s.payslips).values(slips.slice(i, i + 200))
await db.update(s.payrollRuns).set({ grossTotal: String(gT), deductionTotal: String(dT), reimbursementTotal: '0', netTotal: String(nT) }).where(eq(s.payrollRuns.id, run.id))

console.log(`✅ Ops seeded: ${timeRows.length} time entries, ${expRows.length} expenses, ${newHires.length} onboardings, payroll ${period} (${active.length} payslips).`)
process.exit(0)
