import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index'
import { onboardings, onboardingTasks, employees } from '#/db/schema'
import { getSql, n } from './sql.ts'
import { getSessionUser } from './session.ts'

const TASK_TEMPLATE: Array<{ task: string; category: string }> = [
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

export const getOnboarding = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const rows = (await sql`select id, candidate_name, role, department, start_date, status, progress, employee_id
    from onboardings order by created_at desc`) as Array<any>
  const tasks = (await sql`select id, onboarding_id, task, category, done from onboarding_tasks order by sort_order`) as Array<any>
  const byOnb: Record<number, Array<any>> = {}
  for (const t of tasks) (byOnb[t.onboarding_id] ??= []).push(t)

  const stats = (await sql`select
    count(*) total,
    count(*) filter (where status='in_progress') active,
    count(*) filter (where status='completed') completed,
    coalesce(round(avg(progress)),0) avg from onboardings`) as Array<any>

  return {
    stats: {
      total: n(stats[0].total),
      active: n(stats[0].active),
      completed: n(stats[0].completed),
      avgProgress: n(stats[0].avg),
    },
    onboardings: rows.map((r) => ({
      id: r.id,
      candidateName: r.candidate_name,
      role: r.role,
      department: r.department,
      startDate: r.start_date,
      status: r.status,
      progress: n(r.progress),
      employeeId: r.employee_id,
      tasks: (byOnb[r.id] ?? []).map((t) => ({ id: t.id, task: t.task, category: t.category, done: t.done })),
    })),
  }
})

export const createOnboarding = createServerFn({ method: 'POST' })
  .validator((d: { candidateName: string; email: string; role: string; department: string; startDate: string }) => d)
  .handler(async ({ data }) => {
    const me = await getSessionUser()
    if (!me || !['manager', 'hr', 'admin'].includes(me.role)) return { ok: false as const, error: 'Not authorised' }
    if (!data.candidateName.trim()) return { ok: false as const, error: 'Candidate name required' }
    const onb = (
      await db
        .insert(onboardings)
        .values({
          candidateName: data.candidateName.trim(),
          email: data.email || null,
          role: data.role || 'New hire',
          department: data.department,
          startDate: data.startDate || new Date().toISOString().slice(0, 10),
          status: 'in_progress',
          progress: 0,
        })
        .returning()
    )[0]
    await db.insert(onboardingTasks).values(
      TASK_TEMPLATE.map((t, i) => ({ onboardingId: onb.id, task: t.task, category: t.category, sortOrder: i })),
    )
    return { ok: true as const }
  })

export const toggleOnboardingTask = createServerFn({ method: 'POST' })
  .validator((d: { taskId: number }) => d)
  .handler(async ({ data }) => {
    const sql = getSql()
    const me = await getSessionUser()
    if (!me || !['manager', 'hr', 'admin'].includes(me.role)) return { ok: false as const, error: 'Not authorised' }
    const task = (await sql`select id, onboarding_id, done from onboarding_tasks where id=${data.taskId}`)[0]
    if (!task) return { ok: false as const, error: 'Task not found' }
    await sql`update onboarding_tasks set done = not done where id=${data.taskId}`

    const onbId = task.onboarding_id
    const counts = (await sql`select count(*) total, count(*) filter (where done) done from onboarding_tasks where onboarding_id=${onbId}`)[0]
    const total = n(counts.total)
    const done = n(counts.done)
    const progress = total ? Math.round((done / total) * 100) : 0
    const status = progress === 100 ? 'completed' : 'in_progress'
    await sql`update onboardings set progress=${progress}, status=${status} where id=${onbId}`

    // cascade: completing onboarding creates an active employee record
    if (progress === 100) {
      const onb = (await db.select().from(onboardings).where(eq(onboardings.id, onbId)))[0]
      if (onb && !onb.employeeId) {
        const email = onb.email || `${onb.candidateName.toLowerCase().replace(/[^a-z]+/g, '.')}.${Date.now()}@peopleos.co`
        const emp = (
          await db
            .insert(employees)
            .values({
              name: onb.candidateName,
              email,
              department: onb.department,
              designation: onb.role,
              employmentType: 'full-time',
              location: 'Hyderabad',
              status: 'active',
              gender: 'male',
              dateOfJoining: onb.startDate,
              ctc: '600000',
              netPay: '40000',
              performanceRating: '3.5',
              leaveBalance: '15',
            })
            .returning()
        )[0]
        await db.update(onboardings).set({ employeeId: emp.id }).where(eq(onboardings.id, onbId))
      }
    }
    return { ok: true as const, progress }
  })
