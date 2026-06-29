import { createServerFn } from '@tanstack/react-start'
import { eq, desc } from 'drizzle-orm'
import { db } from '#/db/index'
import { employees, recognitions } from '#/db/schema'
import { getSql, n } from './sql.ts'

// ---- Directory ----
export const listEmployees = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const rows = (await sql`
    select id, name, email, department, designation, location, employment_type, status, gender, flight_risk
    from employees where status <> 'exited' order by name`) as Array<any>
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    email: r.email,
    department: r.department,
    designation: r.designation,
    location: r.location,
    employmentType: r.employment_type,
    status: r.status,
    gender: r.gender,
    flightRisk: r.flight_risk,
  }))
})

export const getEmployee = createServerFn({ method: 'GET' })
  .validator((id: number) => id)
  .handler(async ({ data: id }) => {
    const emp = (await db.select().from(employees).where(eq(employees.id, id)))[0]
    if (!emp) return null
    let manager: { id: number; name: string; designation: string } | null = null
    if (emp.managerId) {
      const m = (await db.select().from(employees).where(eq(employees.id, emp.managerId)))[0]
      if (m) manager = { id: m.id, name: m.name, designation: m.designation }
    }
    const reports = await db
      .select({ id: employees.id, name: employees.name, designation: employees.designation })
      .from(employees)
      .where(eq(employees.managerId, id))
    const kudos = await db
      .select()
      .from(recognitions)
      .where(eq(recognitions.toEmployeeId, id))
      .orderBy(desc(recognitions.createdAt))
      .limit(5)
    return { employee: emp, manager, reports, kudos }
  })

// ---- Engagement ----
export const getEngagement = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()
  const feed = (await sql`
    select from_name, to_name, department, value, message, created_at
    from recognitions order by created_at desc limit 12`) as Array<any>
  const anns = (await sql`
    select title, body, category, author, created_at from announcements order by created_at desc`) as Array<any>

  const enpsRows = (await sql`
    select
      count(*) total,
      count(*) filter (where score >= 9) promoters,
      count(*) filter (where score between 7 and 8) passives,
      count(*) filter (where score <= 6) detractors
    from survey_responses`) as Array<any>
  const e = enpsRows[0]
  const total = n(e.total) || 1
  const promoters = n(e.promoters)
  const passives = n(e.passives)
  const detractors = n(e.detractors)
  const enps = Math.round((promoters / total) * 100 - (detractors / total) * 100)

  const recThisMonth = n(
    (await sql`select count(*) c from recognitions where created_at >= date_trunc('month', date '2026-06-29')`)[0].c,
  )
  const byValue = (await sql`select value, count(*) c from recognitions group by value order by c desc`) as Array<any>

  return {
    feed: feed.map((r) => ({
      from: r.from_name,
      to: r.to_name,
      department: r.department,
      value: r.value,
      message: r.message,
      when: r.created_at,
    })),
    announcements: anns.map((a) => ({
      title: a.title,
      body: a.body,
      category: a.category,
      author: a.author,
      when: a.created_at,
    })),
    enps: {
      score: enps,
      promoters: Math.round((promoters / total) * 100),
      passives: Math.round((passives / total) * 100),
      detractors: Math.round((detractors / total) * 100),
      responses: n(e.total),
    },
    recognitionsThisMonth: recThisMonth,
    topValues: byValue.map((v) => ({ label: v.value, value: n(v.c) })),
  }
})

export const createRecognition = createServerFn({ method: 'POST' })
  .validator((d: { fromName: string; toEmployeeId: number; value: string; message: string }) => d)
  .handler(async ({ data }) => {
    const to = (await db.select().from(employees).where(eq(employees.id, data.toEmployeeId)))[0]
    if (!to) return { ok: false as const, error: 'Employee not found' }
    await db.insert(recognitions).values({
      fromName: data.fromName || 'Anonymous',
      toEmployeeId: to.id,
      toName: to.name,
      department: to.department,
      value: data.value,
      message: data.message.slice(0, 400),
    })
    return { ok: true as const }
  })
