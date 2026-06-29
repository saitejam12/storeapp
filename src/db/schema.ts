import {
  pgTable,
  serial,
  integer,
  varchar,
  boolean,
  date,
  timestamp,
  numeric,
} from 'drizzle-orm/pg-core'

/**
 * PeopleOS — HR Analytics Suite schema
 * All dashboard metrics are derived from these tables.
 */

export const departments = pgTable('departments', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 64 }).notNull().unique(),
  headcountTarget: integer('headcount_target').default(0),
})

export const employees = pgTable('employees', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 160 }).notNull().unique(),
  department: varchar('department', { length: 64 }).notNull(),
  designation: varchar('designation', { length: 120 }).notNull(),
  // full-time | part-time | contract
  employmentType: varchar('employment_type', { length: 24 })
    .notNull()
    .default('full-time'),
  location: varchar('location', { length: 64 }).notNull().default('Hyderabad'),
  // active | on_leave | notice | exited
  status: varchar('status', { length: 24 }).notNull().default('active'),
  gender: varchar('gender', { length: 16 }).notNull().default('male'),
  dateOfJoining: date('date_of_joining').notNull(),
  ctc: numeric('ctc', { precision: 12, scale: 2 }).notNull().default('0'),
  // monthly net pay used for payroll roll-up
  netPay: numeric('net_pay', { precision: 12, scale: 2 }).notNull().default('0'),
  performanceRating: numeric('performance_rating', { precision: 3, scale: 1 })
    .notNull()
    .default('3.0'),
  isTopPerformer: boolean('is_top_performer').notNull().default(false),
  lastAppraisalDate: date('last_appraisal_date'),
  // none | high | critical
  flightRisk: varchar('flight_risk', { length: 16 }).notNull().default('none'),
  appraisalOverdue: boolean('appraisal_overdue').notNull().default(false),
  policyUnsigned: boolean('policy_unsigned').notNull().default(false),
  kycMissing: boolean('kyc_missing').notNull().default(false),
  leaveBalance: numeric('leave_balance', { precision: 4, scale: 1 })
    .notNull()
    .default('15'),
  // reporting line (org structure)
  managerId: integer('manager_id'),
  createdAt: timestamp('created_at').defaultNow(),
})

// Authentication / RBAC
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  employeeId: integer('employee_id').references(() => employees.id),
  name: varchar('name', { length: 120 }).notNull(),
  email: varchar('email', { length: 160 }).notNull().unique(),
  passwordHash: varchar('password_hash', { length: 200 }).notNull(),
  // employee | manager | hr | admin
  role: varchar('role', { length: 16 }).notNull().default('employee'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const attendanceRecords = pgTable('attendance_records', {
  id: serial('id').primaryKey(),
  employeeId: integer('employee_id')
    .notNull()
    .references(() => employees.id),
  department: varchar('department', { length: 64 }).notNull(),
  day: date('day').notNull(),
  // present | absent | wfh | leave
  status: varchar('status', { length: 16 }).notNull().default('present'),
  late: boolean('late').notNull().default(false),
  earlyExit: boolean('early_exit').notNull().default(false),
  overtimeHours: numeric('overtime_hours', { precision: 4, scale: 1 })
    .notNull()
    .default('0'),
})

export const leaveRequests = pgTable('leave_requests', {
  id: serial('id').primaryKey(),
  employeeId: integer('employee_id')
    .notNull()
    .references(() => employees.id),
  employeeName: varchar('employee_name', { length: 120 }).notNull(),
  department: varchar('department', { length: 64 }).notNull(),
  // casual | sick | earned | maternity | paternity | comp-off
  type: varchar('type', { length: 24 }).notNull(),
  days: numeric('days', { precision: 4, scale: 1 }).notNull().default('1'),
  startDate: date('start_date').notNull(),
  // pending | approved | escalated | rejected
  status: varchar('status', { length: 16 }).notNull().default('approved'),
  createdAt: timestamp('created_at').defaultNow(),
})

export const exits = pgTable('exits', {
  id: serial('id').primaryKey(),
  employeeName: varchar('employee_name', { length: 120 }).notNull(),
  department: varchar('department', { length: 64 }).notNull(),
  exitDate: date('exit_date').notNull(),
  // voluntary | involuntary
  type: varchar('type', { length: 16 }).notNull().default('voluntary'),
  // salary | growth | management | personal | competitor
  reason: varchar('reason', { length: 24 }).notNull(),
  regrettable: boolean('regrettable').notNull().default(false),
  // under_1yr | 1_2yr | 2_4yr | 4yr_plus
  tenureBucket: varchar('tenure_bucket', { length: 16 }).notNull(),
  noticePeriodDays: integer('notice_period_days').notNull().default(30),
  counterOfferAccepted: boolean('counter_offer_accepted')
    .notNull()
    .default(false),
})

export const jobOpenings = pgTable('job_openings', {
  id: serial('id').primaryKey(),
  role: varchar('role', { length: 120 }).notNull(),
  department: varchar('department', { length: 64 }).notNull(),
  // critical | at_risk | in_progress | on_track
  status: varchar('status', { length: 16 }).notNull().default('in_progress'),
  openedDate: date('opened_date').notNull(),
  daysOpen: integer('days_open').notNull().default(0),
  isCritical: boolean('is_critical').notNull().default(false),
  // tech | sales | others
  category: varchar('category', { length: 24 }).notNull().default('others'),
})

export const applications = pgTable('applications', {
  id: serial('id').primaryKey(),
  jobId: integer('job_id').references(() => jobOpenings.id),
  candidateName: varchar('candidate_name', { length: 120 }).notNull(),
  department: varchar('department', { length: 64 }).notNull(),
  // applied | screened | interviewed | offer | joined | declined
  stage: varchar('stage', { length: 16 }).notNull().default('applied'),
  // linkedin | referral | job_boards | agency | direct
  source: varchar('source', { length: 16 }).notNull().default('linkedin'),
  gender: varchar('gender', { length: 16 }).notNull().default('male'),
  // for declined offers: salary | location | counter_offer | other
  declineReason: varchar('decline_reason', { length: 24 }),
  appliedDate: date('applied_date').notNull(),
})

export const complianceItems = pgTable('compliance_items', {
  id: serial('id').primaryKey(),
  label: varchar('label', { length: 120 }).notNull(),
  // count | date | status
  kind: varchar('kind', { length: 16 }).notNull().default('count'),
  value: varchar('value', { length: 64 }).notNull(),
  // alert | warn | ok | info
  tone: varchar('tone', { length: 16 }).notNull().default('info'),
  sortOrder: integer('sort_order').notNull().default(0),
})

export const statutoryReports = pgTable('statutory_reports', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 160 }).notNull(),
  frequency: varchar('frequency', { length: 24 }).notNull(),
  nextDue: date('next_due').notNull(),
  // pending | in_progress | done
  status: varchar('status', { length: 16 }).notNull().default('pending'),
  responsibility: varchar('responsibility', { length: 64 }).notNull(),
})

export const scheduledReports = pgTable('scheduled_reports', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 160 }).notNull(),
  cadence: varchar('cadence', { length: 32 }).notNull(),
  // ok | info | warn
  tone: varchar('tone', { length: 16 }).notNull().default('ok'),
})

export const prebuiltReports = pgTable('prebuilt_reports', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 120 }).notNull(),
  subtitle: varchar('subtitle', { length: 200 }).notNull(),
  category: varchar('category', { length: 24 }).notNull().default('HR'),
  formats: varchar('formats', { length: 64 }).notNull().default('PDF,Excel'),
  icon: varchar('icon', { length: 32 }).notNull().default('file'),
})
