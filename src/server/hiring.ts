import { createServerFn } from '@tanstack/react-start'
import { eq } from 'drizzle-orm'
import { db } from '#/db/index'
import { applications, jobOpenings } from '#/db/schema'
import { getSql, n } from './sql.ts'

export const STAGES = ['applied', 'screened', 'interviewed', 'offer', 'joined'] as const
export type Stage = (typeof STAGES)[number]

export const getHiring = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()

  const jobs = (await sql`
    select j.id, j.role, j.department, j.status, j.days_open, j.is_critical,
           count(a.id) applicants
    from job_openings j
    left join applications a on a.job_id = j.id
    group by j.id order by j.days_open desc`) as Array<any>

  const stageCounts = (await sql`select stage, count(*) c from applications group by stage`) as Array<any>
  const sc = (st: string) => n(stageCounts.find((r) => r.stage === st)?.c)

  // a manageable slice of candidates per pipeline column
  const cands = (await sql`
    select id, candidate_name, department, source, stage
    from applications
    where stage in ('applied','screened','interviewed','offer','joined')
    order by applied_date desc`) as Array<any>

  const pipeline: Record<string, Array<any>> = {
    applied: [],
    screened: [],
    interviewed: [],
    offer: [],
    joined: [],
  }
  for (const c of cands) {
    if (pipeline[c.stage] && pipeline[c.stage].length < 12) {
      pipeline[c.stage].push({
        id: c.id,
        name: c.candidate_name,
        department: c.department,
        source: c.source,
      })
    }
  }

  return {
    kpis: {
      openRoles: jobs.length,
      critical: jobs.filter((j) => j.is_critical).length,
      totalApplications: cands.length,
      inPipeline: sc('applied') + sc('screened') + sc('interviewed'),
      offers: sc('offer'),
      joined: sc('joined'),
    },
    jobs: jobs.map((j) => ({
      id: j.id,
      role: j.role,
      department: j.department,
      status: j.status,
      daysOpen: n(j.days_open),
      applicants: n(j.applicants),
    })),
    columns: STAGES.map((st) => ({
      stage: st,
      count: sc(st),
      candidates: pipeline[st],
    })),
  }
})

export const moveApplication = createServerFn({ method: 'POST' })
  .validator((d: { id: number; toStage: Stage }) => d)
  .handler(async ({ data }) => {
    await db
      .update(applications)
      .set({ stage: data.toStage })
      .where(eq(applications.id, data.id))
    return { ok: true as const }
  })

export const createJob = createServerFn({ method: 'POST' })
  .validator((d: { role: string; department: string; category: string; critical: boolean }) => d)
  .handler(async ({ data }) => {
    if (!data.role.trim()) return { ok: false as const, error: 'Role is required' }
    await db.insert(jobOpenings).values({
      role: data.role.trim(),
      department: data.department,
      status: data.critical ? 'critical' : 'in_progress',
      openedDate: new Date().toISOString().slice(0, 10),
      daysOpen: 0,
      isCritical: data.critical,
      category: data.category,
    })
    return { ok: true as const }
  })
