import { createFileRoute } from '@tanstack/react-router'
import { Download, Users, IndianRupee, TrendingDown, Calendar, Briefcase, ShieldCheck } from 'lucide-react'
import { Card } from '#/components/ui'
import { downloadReport } from '#/lib/download'
import { requireRole } from '#/lib/guard'

export const Route = createFileRoute('/_app/export')({
  beforeLoad: ({ context }) => requireRole(context.user, ['hr', 'admin']),
  component: ExportCenter,
})

const exports = [
  { title: 'Headcount summary', desc: 'All employees, dept, type, location & status', icon: <Users size={18} className="text-blue-500" /> },
  { title: 'Payroll register', desc: 'CTC and net pay by employee', icon: <IndianRupee size={18} className="text-emerald-500" /> },
  { title: 'Attrition report', desc: 'Exits with reason and tenure at exit', icon: <TrendingDown size={18} className="text-red-500" /> },
  { title: 'Leave utilization', desc: 'Leave requests by type and status', icon: <Calendar size={18} className="text-amber-500" /> },
  { title: 'Recruitment funnel', desc: 'Open roles, status and days open', icon: <Briefcase size={18} className="text-violet-500" /> },
  { title: 'Compliance checklist', desc: 'Statutory filings and due dates', icon: <ShieldCheck size={18} className="text-teal-500" /> },
]

function ExportCenter() {
  return (
    <div className="space-y-5">
      <p className="text-sm text-slate-500">
        Download live data straight from the database as CSV. Each export reflects the current dataset.
      </p>
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
        {exports.map((e) => (
          <Card key={e.title} className="flex flex-col p-5">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50">
                {e.icon}
              </span>
              <div>
                <div className="text-sm font-semibold text-slate-800">{e.title}</div>
                <div className="text-xs text-slate-400">{e.desc}</div>
              </div>
            </div>
            <button
              onClick={() => downloadReport(e.title)}
              className="mt-4 flex items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              <Download size={15} /> Download CSV
            </button>
          </Card>
        ))}
      </div>
    </div>
  )
}
