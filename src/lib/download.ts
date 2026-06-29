import { exportCsv } from '#/server/metrics'

const kindFor: Record<string, string> = {
  'Headcount summary': 'headcount',
  'Attrition report': 'attrition',
  'Payroll register': 'payroll',
  'Leave utilization': 'leave',
  'Recruitment funnel': 'recruitment',
  'Compliance checklist': 'compliance',
}

export async function downloadReport(title: string) {
  const kind = kindFor[title] ?? 'headcount'
  const { filename, csv } = await exportCsv({ data: kind })
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}
