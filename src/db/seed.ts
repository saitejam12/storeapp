/**
 * Seed script for PeopleOS HR Analytics Suite.
 * Run with: npm run db:seed  (tsx src/db/seed.ts)
 *
 * Produces a realistic dataset engineered to reproduce the headline
 * dashboard figures (142 headcount, ~8.4% attrition, ~91% attendance, etc.).
 */
import { config } from 'dotenv'
config({ path: ['.env.local', '.env'] })

import { faker } from '@faker-js/faker'

const { db } = await import('./index.ts')
const s = await import('./schema.ts')

faker.seed(20260629)

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
const REF_TODAY = new Date('2026-06-29')
const iso = (d: Date) => d.toISOString().slice(0, 10)
const daysAgo = (n: number) => {
  const d = new Date(REF_TODAY)
  d.setDate(d.getDate() - n)
  return d
}
const pick = <T>(arr: ReadonlyArray<T>): T =>
  arr[Math.floor(faker.number.float() * arr.length)] as T
const chunk = <T>(arr: Array<T>, size: number): Array<Array<T>> => {
  const out: Array<Array<T>> = []
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size))
  return out
}
async function bulk<T extends Record<string, unknown>>(
  table: any,
  rows: Array<T>,
  size = 400,
) {
  for (const c of chunk(rows, size)) {
    if (c.length) await db.insert(table).values(c)
  }
}

// ---------------------------------------------------------------------------
// reset
// ---------------------------------------------------------------------------
console.log('Clearing existing data…')
await db.delete(s.attendanceRecords)
await db.delete(s.leaveRequests)
await db.delete(s.applications)
await db.delete(s.exits)
await db.delete(s.jobOpenings)
await db.delete(s.employees)
await db.delete(s.departments)
await db.delete(s.complianceItems)
await db.delete(s.statutoryReports)
await db.delete(s.scheduledReports)
await db.delete(s.prebuiltReports)

// ---------------------------------------------------------------------------
// departments  (sum of headcounts = 142)
// ---------------------------------------------------------------------------
const DEPTS: Array<{ name: string; count: number; target: number }> = [
  { name: 'Engineering', count: 48, target: 52 },
  { name: 'Sales', count: 28, target: 30 },
  { name: 'Operations', count: 22, target: 22 },
  { name: 'Product', count: 14, target: 16 },
  { name: 'Marketing', count: 12, target: 12 },
  { name: 'Finance', count: 10, target: 10 },
  { name: 'HR', count: 8, target: 8 },
]
await bulk(
  s.departments,
  DEPTS.map((d) => ({ name: d.name, headcountTarget: d.target })),
)

const LOCATIONS = ['Hyderabad', 'Bangalore', 'Remote', 'Pune'] as const
const TYPES = ['full-time', 'part-time', 'contract'] as const

const designationsByDept: Record<string, Array<string>> = {
  Engineering: [
    'Software Engineer',
    'Sr. Software Engineer',
    'Staff Engineer',
    'Engineering Manager',
    'QA Engineer',
    'DevOps Engineer',
  ],
  Sales: ['Account Executive', 'Sr. Account Executive', 'Sales Manager', 'SDR'],
  Operations: ['Operations Associate', 'Ops Lead', 'Operations Manager'],
  Product: ['Product Manager', 'Sr. Product Manager', 'Product Designer'],
  Marketing: ['Marketing Associate', 'Content Strategist', 'Growth Manager'],
  Finance: ['Accountant', 'Financial Analyst', 'Finance Manager'],
  HR: ['HR Associate', 'HR Business Partner', 'Recruiter'],
}

type EmpSeed = {
  name: string
  email: string
  department: string
  designation: string
  employmentType: string
  location: string
  status: string
  gender: string
  dateOfJoining: string
  netPay: string
  ctc: string
  performanceRating: string
  isTopPerformer: boolean
  lastAppraisalDate: string | null
  flightRisk: string
  appraisalOverdue: boolean
  policyUnsigned: boolean
  kycMissing: boolean
  leaveBalance: string
}

const employees: Array<EmpSeed> = []
let emailSeq = 0
const mkEmail = (name: string) => {
  emailSeq++
  const slug = name.toLowerCase().replace(/[^a-z]+/g, '.')
  return `${slug}.${emailSeq}@peopleos.co`
}

function makeEmployee(opts: Partial<EmpSeed> & { department: string }): EmpSeed {
  const dept = opts.department
  const gender = opts.gender ?? (faker.number.float() < 0.36 ? 'female' : 'male')
  const name =
    opts.name ??
    faker.person.fullName({ sex: gender === 'female' ? 'female' : 'male' })
  const designation =
    opts.designation ?? pick(designationsByDept[dept] ?? ['Associate'])
  const tenureDays = faker.number.int({ min: 40, max: 2200 })
  const netPay = faker.number.int({ min: 26000, max: 130000 })
  const rating = faker.number.float({ min: 2.6, max: 4.9, fractionDigits: 1 })
  return {
    name,
    email: mkEmail(name),
    department: dept,
    designation,
    employmentType:
      opts.employmentType ??
      (faker.number.float() < 0.85
        ? 'full-time'
        : faker.number.float() < 0.6
          ? 'contract'
          : 'part-time'),
    location: opts.location ?? (faker.number.float() < 0.7 ? 'Hyderabad' : pick(LOCATIONS)),
    status: opts.status ?? 'active',
    gender,
    dateOfJoining: opts.dateOfJoining ?? iso(daysAgo(tenureDays)),
    netPay: String(netPay),
    ctc: String(Math.round(netPay * 13.5)),
    performanceRating: opts.performanceRating ?? String(rating),
    isTopPerformer: opts.isTopPerformer ?? rating >= 4.5,
    lastAppraisalDate: opts.lastAppraisalDate ?? iso(daysAgo(faker.number.int({ min: 30, max: 300 }))),
    flightRisk: opts.flightRisk ?? 'none',
    appraisalOverdue: opts.appraisalOverdue ?? false,
    policyUnsigned: opts.policyUnsigned ?? false,
    kycMissing: opts.kycMissing ?? false,
    leaveBalance: opts.leaveBalance ?? String(faker.number.float({ min: 2, max: 12, fractionDigits: 1 })),
  }
}

// --- named flight-risk employees (shown in Attrition > Flight risk table) ---
employees.push(
  makeEmployee({ name: 'Ankit R.', department: 'Engineering', gender: 'male', flightRisk: 'critical' }),
  makeEmployee({ name: 'Meena S.', department: 'Sales', gender: 'female', flightRisk: 'critical' }),
  makeEmployee({ name: 'Tarun P.', department: 'Engineering', gender: 'male', flightRisk: 'high' }),
  makeEmployee({ name: 'Kavya N.', department: 'Operations', gender: 'female', flightRisk: 'high' }),
  makeEmployee({ name: 'Sriram D.', department: 'Sales', gender: 'male', flightRisk: 'high' }),
)

// --- named employees with pending leave (shown in Attendance > approvals) ---
const pendingLeavePeople = [
  { name: 'Ravi M.', department: 'Engineering', gender: 'male', type: 'earned', days: '5', status: 'pending' },
  { name: 'Priya S.', department: 'Marketing', gender: 'female', type: 'sick', days: '2', status: 'pending' },
  { name: 'Arun K.', department: 'Operations', gender: 'male', type: 'casual', days: '1', status: 'pending' },
  { name: 'Deepa R.', department: 'HR', gender: 'female', type: 'comp-off', days: '1', status: 'pending' },
  { name: 'Suresh P.', department: 'Sales', gender: 'male', type: 'paternity', days: '5', status: 'escalated' },
]
for (const p of pendingLeavePeople) {
  employees.push(makeEmployee({ name: p.name, department: p.department, gender: p.gender }))
}

// --- remaining headcount, filling each department to target count ---
const namedByDept: Record<string, number> = {}
for (const e of employees) namedByDept[e.department] = (namedByDept[e.department] ?? 0) + 1
for (const d of DEPTS) {
  const remaining = d.count - (namedByDept[d.name] ?? 0)
  for (let i = 0; i < remaining; i++) {
    employees.push(makeEmployee({ department: d.name }))
  }
}

// --- status distribution: active 136, on_leave 4, notice 2 ---
const shuffled = [...employees.keys()].sort(() => faker.number.float() - 0.5)
let onLeave = 4
let notice = 2
for (const idx of shuffled) {
  if (onLeave > 0) {
    employees[idx].status = 'on_leave'
    onLeave--
  } else if (notice > 0) {
    employees[idx].status = 'notice'
    notice--
  } else break
}

// --- additional flight-risk flags to reach Eng 5 / Sales 4 / Ops 2 = 11 ---
function flagExtraRisk(dept: string, n: number) {
  let done = 0
  for (const e of employees) {
    if (done >= n) break
    if (e.department === dept && e.flightRisk === 'none' && e.status === 'active') {
      e.flightRisk = 'high'
      done++
    }
  }
}
flagExtraRisk('Engineering', 3) // +3 -> 5
flagExtraRisk('Sales', 2) // +2 -> 4
flagExtraRisk('Operations', 1) // +1 -> 2

// --- compliance flags: 11 overdue appraisals, 7 unsigned policies, 3 KYC ---
const idxs = [...employees.keys()]
const sample = (arr: Array<number>, n: number) =>
  [...arr].sort(() => faker.number.float() - 0.5).slice(0, n)
for (const i of sample(idxs, 11)) {
  employees[i].appraisalOverdue = true
  employees[i].lastAppraisalDate = iso(daysAgo(faker.number.int({ min: 400, max: 600 })))
}
for (const i of sample(idxs, 7)) employees[i].policyUnsigned = true
for (const i of sample(idxs, 3)) employees[i].kycMissing = true

// --- recent joiners: +4 this month ---
for (const i of sample(idxs, 4)) employees[i].dateOfJoining = iso(daysAgo(faker.number.int({ min: 1, max: 25 })))

// --- normalise payroll so monthly net pay sums to ~₹58.2L ---
const activeForPay = employees.filter((e) => e.status !== 'exited')
const rawSum = activeForPay.reduce((a, e) => a + Number(e.netPay), 0)
const scale = 5820000 / rawSum
for (const e of employees) {
  const np = Math.round(Number(e.netPay) * scale)
  e.netPay = String(np)
  e.ctc = String(Math.round(np * 13.5))
}

console.log(`Inserting ${employees.length} employees…`)
await bulk(s.employees, employees)

// fetch ids back (ordered by id) so we can reference employees for child rows
const empRows = await db.select().from(s.employees)
const empByName: Record<string, (typeof empRows)[number]> = {}
for (const e of empRows) empByName[e.name] = e

// ---------------------------------------------------------------------------
// attendance
// ---------------------------------------------------------------------------
console.log('Building attendance…')
type AttSeed = {
  employeeId: number
  department: string
  day: string
  status: string
  late: boolean
  earlyExit: boolean
  overtimeHours: string
}
const attendance: Array<AttSeed> = []

// snapshot day (today): present 129 (incl 22 wfh, 4 late), absent 9, leave 4
function buildDay(day: string, presentCount: number, wfh: number, late: number, absent: number, leave: number) {
  const pool = [...empRows]
    .filter((e) => e.status !== 'exited')
    .sort(() => faker.number.float() - 0.5)
  let i = 0
  const rows: Array<AttSeed> = []
  const take = (n: number, build: (e: (typeof empRows)[number], k: number) => AttSeed) => {
    for (let k = 0; k < n && i < pool.length; k++, i++) rows.push(build(pool[i], k))
  }
  // present in office
  take(presentCount - wfh, (e, k) => ({
    employeeId: e.id,
    department: e.department,
    day,
    status: 'present',
    late: k < late,
    earlyExit: false,
    overtimeHours: '0',
  }))
  // wfh (also counts as present)
  take(wfh, (e) => ({
    employeeId: e.id,
    department: e.department,
    day,
    status: 'wfh',
    late: false,
    earlyExit: false,
    overtimeHours: '0',
  }))
  take(absent, (e) => ({
    employeeId: e.id,
    department: e.department,
    day,
    status: 'absent',
    late: false,
    earlyExit: false,
    overtimeHours: '0',
  }))
  take(leave, (e) => ({
    employeeId: e.id,
    department: e.department,
    day,
    status: 'leave',
    late: false,
    earlyExit: false,
    overtimeHours: '0',
  }))
  return rows
}

// today (2026-06-29): 129 present / 142
attendance.push(...buildDay(iso(REF_TODAY), 129, 22, 4, 9, 4))

// prior week heatmap: Mon94 Tue93 Wed87 Thu91 Fri85 (% of 142)
const heatmap = [
  { day: iso(daysAgo(7)), present: 133, wfh: 20 }, // Mon 94%
  { day: iso(daysAgo(6)), present: 132, wfh: 24 }, // Tue 93%
  { day: iso(daysAgo(5)), present: 124, wfh: 18 }, // Wed 87%
  { day: iso(daysAgo(4)), present: 129, wfh: 22 }, // Thu 91%
  { day: iso(daysAgo(3)), present: 121, wfh: 19 }, // Fri 85%
]
for (const h of heatmap) {
  const absent = 142 - h.present
  attendance.push(...buildDay(h.day, h.present, h.wfh, faker.number.int({ min: 3, max: 8 }), Math.round(absent * 0.7), absent - Math.round(absent * 0.7)))
}

// monthly trend: one representative day per month for the prior 11 months
const monthRates: Array<{ monthsBack: number; rate: number }> = [
  { monthsBack: 11, rate: 0.92 },
  { monthsBack: 10, rate: 0.945 },
  { monthsBack: 9, rate: 0.935 },
  { monthsBack: 8, rate: 0.905 },
  { monthsBack: 7, rate: 0.875 },
  { monthsBack: 6, rate: 0.82 },
  { monthsBack: 5, rate: 0.885 },
  { monthsBack: 4, rate: 0.925 },
  { monthsBack: 3, rate: 0.9 },
  { monthsBack: 2, rate: 0.905 },
  { monthsBack: 1, rate: 0.9 },
]
for (const m of monthRates) {
  const d = new Date(REF_TODAY)
  d.setMonth(d.getMonth() - m.monthsBack)
  d.setDate(15)
  const present = Math.round(142 * m.rate)
  const wfh = Math.round(present * 0.15)
  const absent = 142 - present
  attendance.push(...buildDay(iso(d), present, wfh, faker.number.int({ min: 2, max: 6 }), Math.round(absent * 0.7), absent - Math.round(absent * 0.7)))
}

// inject this-month overtime (~312 hrs), late (~41), early exits (~27)
const juneRows = attendance.filter((r) => r.day.startsWith('2026-06') && (r.status === 'present' || r.status === 'wfh'))
const shuffleJune = [...juneRows].sort(() => faker.number.float() - 0.5)
// 312 overtime hours spread across ~140 rows
let otBudget = 312
const otRows = shuffleJune.slice(0, 145)
for (let i = 0; i < otRows.length; i++) {
  const remainingRows = otRows.length - i
  const v = i === otRows.length - 1 ? otBudget : Math.min(otBudget, faker.number.float({ min: 0.5, max: 4, fractionDigits: 1 }))
  otRows[i].overtimeHours = String(v)
  otBudget = Math.max(0, +(otBudget - v).toFixed(1))
  if (remainingRows <= 1) break
}
// late arrivals = 41 this month, early exits = 27
const lateRows = [...juneRows].sort(() => faker.number.float() - 0.5)
let lateCount = 0
for (const r of lateRows) {
  if (lateCount >= 41) break
  r.late = true
  lateCount++
}
let earlyCount = 0
for (const r of [...juneRows].sort(() => faker.number.float() - 0.5)) {
  if (earlyCount >= 27) break
  r.earlyExit = true
  earlyCount++
}

console.log(`Inserting ${attendance.length} attendance rows…`)
await bulk(s.attendanceRecords, attendance)

// ---------------------------------------------------------------------------
// leave requests
// ---------------------------------------------------------------------------
console.log('Building leave requests…')
type LeaveSeed = {
  employeeId: number
  employeeName: string
  department: string
  type: string
  days: string
  startDate: string
  status: string
}
const leaves: Array<LeaveSeed> = []

// pending / escalated approvals (named)
for (const p of pendingLeavePeople) {
  const e = empByName[p.name]
  leaves.push({
    employeeId: e.id,
    employeeName: p.name,
    department: p.department,
    type: p.type,
    days: p.days,
    startDate: iso(daysAgo(faker.number.int({ min: 1, max: 6 }))),
    status: p.status,
  })
}

// YTD leave-type day totals to reproduce the breakdown chart
const leaveTypeTargets: Record<string, number> = {
  casual: 330,
  sick: 210,
  earned: 410,
  maternity: 60,
  paternity: 25,
  'comp-off': 90,
}
const sickSpikeMonths = [10, 11, 1] // Nov, Dec, Feb (0-indexed)
const nonExited = empRows.filter((e) => e.status !== 'exited')
// keep 14 employees with zero leave
const zeroLeaveIds = new Set(
  sample(nonExited.map((e) => e.id), 14),
)
const leaveTakers = nonExited.filter((e) => !zeroLeaveIds.has(e.id))

for (const [type, target] of Object.entries(leaveTypeTargets)) {
  let remaining = target
  while (remaining > 0) {
    const e = pick(leaveTakers)
    const days = Math.min(remaining, faker.number.int({ min: 1, max: type === 'earned' ? 5 : 3 }))
    let month: number
    if (type === 'sick' && faker.number.float() < 0.5) {
      month = pick(sickSpikeMonths)
    } else {
      month = faker.number.int({ min: 0, max: 11 })
    }
    const start = new Date(2025, 6, 1)
    start.setMonth(start.getMonth() + month)
    start.setDate(faker.number.int({ min: 1, max: 26 }))
    leaves.push({
      employeeId: e.id,
      employeeName: e.name,
      department: e.department,
      type,
      days: String(days),
      startDate: iso(start),
      status: 'approved',
    })
    remaining -= days
  }
}
console.log(`Inserting ${leaves.length} leave requests…`)
await bulk(s.leaveRequests, leaves)

// ---------------------------------------------------------------------------
// exits  (12 exits across the year -> attrition 12/142 ≈ 8.4%)
// ---------------------------------------------------------------------------
console.log('Building exits…')
const exitDeptPlan: Array<string> = [
  ...Array(4).fill('Engineering'),
  ...Array(3).fill('Sales'),
  ...Array(2).fill('Operations'),
  'HR',
  'Finance',
  'Product',
]
const reasonsPlan: Array<string> = [
  ...Array(5).fill('salary'),
  ...Array(3).fill('growth'),
  ...Array(2).fill('management'),
  'personal',
  'competitor',
]
const tenurePlan: Array<string> = [
  ...Array(4).fill('under_1yr'),
  ...Array(4).fill('1_2yr'),
  ...Array(2).fill('2_4yr'),
  ...Array(2).fill('4yr_plus'),
]
// month offsets (back from today) to shape the rolling attrition line
const exitMonthBack = [11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0]
const typePlan: Array<string> = [
  ...Array(9).fill('voluntary'),
  ...Array(3).fill('involuntary'),
].sort(() => faker.number.float() - 0.5)

const exitRows = exitDeptPlan.map((dept, i) => {
  const d = new Date(REF_TODAY)
  d.setMonth(d.getMonth() - exitMonthBack[i])
  d.setDate(faker.number.int({ min: 2, max: 26 }))
  return {
    employeeName: faker.person.fullName(),
    department: dept,
    exitDate: iso(d),
    type: typePlan[i],
    reason: reasonsPlan[i],
    regrettable: i < 5, // 5 regrettable
    tenureBucket: tenurePlan[i],
    noticePeriodDays: faker.number.int({ min: 30, max: 60 }),
    counterOfferAccepted: i < 2, // 2 retained via counter-offer
  }
})
await bulk(s.exits, exitRows)

// ---------------------------------------------------------------------------
// job openings (12 open; 3 critical; tech 7 / sales 3 / others 2)
// ---------------------------------------------------------------------------
console.log('Building job openings…')
const namedJobs = [
  { role: 'Sr. Backend Engineer', department: 'Engineering', daysOpen: 58, status: 'critical', isCritical: true, category: 'tech' },
  { role: 'Product Manager', department: 'Product', daysOpen: 51, status: 'critical', isCritical: true, category: 'tech' },
  { role: 'Sales Lead', department: 'Sales', daysOpen: 39, status: 'at_risk', isCritical: false, category: 'sales' },
  { role: 'Data Analyst', department: 'Finance', daysOpen: 28, status: 'in_progress', isCritical: false, category: 'tech' },
  { role: 'HR Business Partner', department: 'HR', daysOpen: 19, status: 'in_progress', isCritical: false, category: 'others' },
  { role: 'Marketing Analyst', department: 'Marketing', daysOpen: 14, status: 'on_track', isCritical: false, category: 'others' },
]
const fillerJobs = [
  { role: 'Frontend Engineer', department: 'Engineering', daysOpen: 12, status: 'in_progress', isCritical: false, category: 'tech' },
  { role: 'Platform Engineer', department: 'Engineering', daysOpen: 11, status: 'critical', isCritical: true, category: 'tech' },
  { role: 'QA Engineer', department: 'Engineering', daysOpen: 9, status: 'on_track', isCritical: false, category: 'tech' },
  { role: 'Data Engineer', department: 'Engineering', daysOpen: 7, status: 'on_track', isCritical: false, category: 'tech' },
  { role: 'Account Executive', department: 'Sales', daysOpen: 6, status: 'on_track', isCritical: false, category: 'sales' },
  { role: 'SDR', department: 'Sales', daysOpen: 4, status: 'on_track', isCritical: false, category: 'sales' },
]
const allJobs = [...namedJobs, ...fillerJobs].map((j) => ({
  role: j.role,
  department: j.department,
  status: j.status,
  openedDate: iso(daysAgo(j.daysOpen)),
  daysOpen: j.daysOpen,
  isCritical: j.isCritical,
  category: j.category,
}))
await bulk(s.jobOpenings, allJobs)
const jobRows = await db.select().from(s.jobOpenings)

// ---------------------------------------------------------------------------
// applications (funnel 247 -> 158 -> 79 -> 24 -> 14)
// ---------------------------------------------------------------------------
console.log('Building applications…')
// furthest-stage counts so cumulative funnel matches
const stagePlan: Array<{ stage: string; n: number }> = [
  { stage: 'applied', n: 247 - 158 }, // 89
  { stage: 'screened', n: 158 - 79 }, // 79
  { stage: 'interviewed', n: 79 - 24 }, // 55
  { stage: 'offer', n: 24 - 14 }, // 10
  { stage: 'joined', n: 14 },
]
const sourcePlan: Array<{ source: string; n: number }> = [
  { source: 'linkedin', n: 86 },
  { source: 'referral', n: 69 },
  { source: 'job_boards', n: 45 },
  { source: 'agency', n: 30 },
  { source: 'direct', n: 17 },
]
const sourceBag: Array<string> = []
for (const sp of sourcePlan) for (let i = 0; i < sp.n; i++) sourceBag.push(sp.source)
sourceBag.sort(() => faker.number.float() - 0.5)

const apps: Array<any> = []
let sb = 0
let offerStageCounter = 0
for (const sp of stagePlan) {
  for (let i = 0; i < sp.n; i++) {
    const job = pick(jobRows)
    const gender = faker.number.float() < 0.38 ? 'female' : 'male'
    let stage = sp.stage
    let declineReason: string | null = null
    // mark 2 declined offers within the offer stage
    if (sp.stage === 'offer') {
      offerStageCounter++
      if (offerStageCounter <= 2) {
        stage = 'declined'
        declineReason = offerStageCounter === 1 ? 'salary' : 'location'
      }
    }
    apps.push({
      jobId: job.id,
      candidateName: faker.person.fullName({ sex: gender === 'female' ? 'female' : 'male' }),
      department: job.department,
      stage,
      source: sourceBag[sb++ % sourceBag.length],
      gender,
      declineReason,
      appliedDate: iso(daysAgo(faker.number.int({ min: 1, max: 28 }))),
    })
  }
}
console.log(`Inserting ${apps.length} applications…`)
await bulk(s.applications, apps)

// ---------------------------------------------------------------------------
// compliance / reports reference data
// ---------------------------------------------------------------------------
console.log('Building reference tables…')
await bulk(s.complianceItems, [
  { label: 'Overdue appraisals', kind: 'count', value: '11 employees', tone: 'alert', sortOrder: 1 },
  { label: 'Unsigned policies', kind: 'count', value: '7 pending', tone: 'warn', sortOrder: 2 },
  { label: 'KYC docs missing', kind: 'count', value: '3 employees', tone: 'alert', sortOrder: 3 },
  { label: 'PF filing due', kind: 'date', value: 'Jul 15', tone: 'info', sortOrder: 4 },
  { label: 'Onboarding tasks', kind: 'status', value: 'All clear', tone: 'ok', sortOrder: 5 },
  { label: 'POSH compliance', kind: 'status', value: 'Acknowledged', tone: 'ok', sortOrder: 6 },
])

await bulk(s.statutoryReports, [
  { name: "PF ECR (Employees' Provident Fund)", frequency: 'Monthly', nextDue: '2026-07-15', status: 'pending', responsibility: 'Finance / HR' },
  { name: 'ESI contribution filing', frequency: 'Monthly', nextDue: '2026-07-15', status: 'pending', responsibility: 'Finance / HR' },
  { name: 'TDS Form 24Q', frequency: 'Quarterly', nextDue: '2026-07-31', status: 'in_progress', responsibility: 'Finance' },
  { name: 'Professional Tax', frequency: 'Monthly', nextDue: '2026-07-20', status: 'pending', responsibility: 'Finance' },
  { name: 'POSH Annual Report', frequency: 'Annual', nextDue: '2027-01-31', status: 'pending', responsibility: 'HR' },
])

await bulk(s.scheduledReports, [
  { name: 'Weekly headcount summary', cadence: 'Every Monday', tone: 'ok' },
  { name: 'Monthly attrition digest', cadence: '1st of month', tone: 'info' },
  { name: 'Payroll compliance report', cadence: '25th monthly', tone: 'info' },
  { name: 'Recruitment pipeline update', cadence: 'Every Friday', tone: 'ok' },
  { name: 'Leave balance reminder', cadence: 'Every Monday', tone: 'ok' },
  { name: 'Flight-risk alert', cadence: '1st of month', tone: 'warn' },
])

await bulk(s.prebuiltReports, [
  { title: 'Headcount summary', subtitle: 'Active, inactive, by dept & type', category: 'HR', formats: 'PDF,Excel', icon: 'users' },
  { title: 'Attrition report', subtitle: 'Monthly exits, reasons, tenure at exit', category: 'HR', formats: 'PDF,Excel', icon: 'trending-down' },
  { title: 'Payroll register', subtitle: 'CTC, net pay, deductions by employee', category: 'Payroll', formats: 'PDF,Excel', icon: 'indian-rupee' },
  { title: 'Leave utilization', subtitle: 'Balance, consumed, pending by type', category: 'HR', formats: 'PDF,CSV', icon: 'calendar' },
  { title: 'Recruitment funnel', subtitle: 'Pipeline, source, time-to-hire', category: 'HR', formats: 'PDF,Excel', icon: 'briefcase' },
  { title: 'Compliance checklist', subtitle: 'PF, ESI, TDS, POSH, KYC status', category: 'Compliance', formats: 'PDF,Excel', icon: 'shield-check' },
])

console.log('✅ Seed complete.')
process.exit(0)
