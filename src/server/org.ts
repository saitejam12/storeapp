import { createServerFn } from '@tanstack/react-start'
import { getSql, n } from './sql.ts'

export const getOrg = createServerFn({ method: 'GET' }).handler(async () => {
  const sql = getSql()

  // department heads (roots of the tree)
  const heads = (await sql`
    select id, name, designation, department
    from employees where manager_id is null and status <> 'exited'
    order by department`) as Array<any>

  // everyone's manager, for building sub-trees
  const all = (await sql`
    select id, name, designation, department, manager_id
    from employees where status <> 'exited'`) as Array<any>

  const reportsByMgr: Record<number, Array<any>> = {}
  for (const e of all) {
    if (e.manager_id != null) (reportsByMgr[e.manager_id] ??= []).push(e)
  }

  const deptCounts: Record<string, number> = {}
  for (const e of all) deptCounts[e.department] = (deptCounts[e.department] ?? 0) + 1

  const departments = heads.map((head) => {
    const directs = reportsByMgr[head.id] ?? []
    const managers = directs
      .filter((d) => (reportsByMgr[d.id]?.length ?? 0) > 0)
      .map((m) => ({
        id: m.id,
        name: m.name,
        designation: m.designation,
        reports: reportsByMgr[m.id].length,
      }))
    return {
      department: head.department,
      head: { id: head.id, name: head.name, designation: head.designation },
      directReports: directs.length,
      managers,
      total: deptCounts[head.department] ?? 0,
    }
  })

  const managerCount = Object.keys(reportsByMgr).length
  const totalReports = all.filter((e) => e.manager_id != null).length

  return {
    stats: {
      departments: departments.length,
      managers: managerCount,
      avgSpan: managerCount ? Math.round((totalReports / managerCount) * 10) / 10 : 0,
      ics: all.length - managerCount,
    },
    departments,
  }
})
