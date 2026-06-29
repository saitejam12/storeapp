import { createFileRoute, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import { ClipboardList, UserPlus, CheckCircle2, Plus } from 'lucide-react'
import { getOnboarding, createOnboarding, toggleOnboardingTask } from '#/server/onboarding'
import { Card, CardHeader, KpiCard, Avatar, Badge } from '#/components/ui'
import { requireRole } from '#/lib/guard'

export const Route = createFileRoute('/_app/onboarding')({
  beforeLoad: ({ context }) => requireRole(context.user, ['manager', 'hr', 'admin']),
  loader: async () => getOnboarding(),
  component: Onboarding,
})

const depts = ['Engineering', 'Sales', 'Operations', 'Product', 'Marketing', 'Finance', 'HR']
const catColor: Record<string, string> = {
  docs: 'text-blue-500',
  it: 'text-violet-500',
  orientation: 'text-amber-500',
  compliance: 'text-teal-500',
}
const fmt = (d: string) => new Date(d).toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })

function Onboarding() {
  const d = Route.useLoaderData()
  const router = useRouter()
  const [open, setOpen] = useState<number | null>(d.onboardings[0]?.id ?? null)
  const [showForm, setShowForm] = useState(false)
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [role, setRole] = useState('')
  const [dept, setDept] = useState('Engineering')
  const [start, setStart] = useState('')
  const [acting, setActing] = useState<number | null>(null)

  async function create(e: React.FormEvent) {
    e.preventDefault()
    await createOnboarding({ data: { candidateName: name, email, role, department: dept, startDate: start } })
    setName(''); setEmail(''); setRole(''); setStart(''); setShowForm(false)
    router.invalidate()
  }
  async function toggle(taskId: number) {
    setActing(taskId)
    await toggleOnboardingTask({ data: { taskId } })
    setActing(null)
    router.invalidate()
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard icon={<UserPlus size={15} />} label="In onboarding" value={String(d.stats.active)} delta="Active journeys" deltaTone="blue" footer="New hires in progress" />
        <KpiCard icon={<CheckCircle2 size={15} />} label="Completed" value={String(d.stats.completed)} valueTone="green" delta="Fully onboarded" deltaTone="green" footer="Converted to employees" />
        <KpiCard icon={<ClipboardList size={15} />} label="Avg progress" value={`${d.stats.avgProgress}%`} delta="Across journeys" deltaTone="amber" footer="Checklist completion" />
        <KpiCard icon={<ClipboardList size={15} />} label="Total journeys" value={String(d.stats.total)} delta="All time" deltaTone="slate" footer="Onboarding records" />
      </div>

      <Card>
        <div className="flex items-center justify-between px-5 pt-4">
          <h3 className="text-sm font-semibold text-slate-800">New hires</h3>
          <button onClick={() => setShowForm((s) => !s)} className="flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-blue-700">
            <Plus size={13} /> Start onboarding
          </button>
        </div>
        {showForm ? (
          <form onSubmit={create} className="mx-5 mt-3 grid grid-cols-1 gap-3 rounded-lg bg-slate-50 p-4 sm:grid-cols-5">
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Candidate name" required className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <input value={role} onChange={(e) => setRole(e.target.value)} placeholder="Role" className="rounded-lg border border-slate-200 px-3 py-2 text-sm" />
            <select value={dept} onChange={(e) => setDept(e.target.value)} className="rounded-lg border border-slate-200 px-3 py-2 text-sm">
              {depts.map((dp) => <option key={dp}>{dp}</option>)}
            </select>
            <div className="flex gap-2">
              <input type="date" value={start} onChange={(e) => setStart(e.target.value)} className="w-full rounded-lg border border-slate-200 px-2 py-2 text-sm" />
              <button type="submit" className="rounded-lg bg-blue-600 px-3 py-2 text-xs font-medium text-white hover:bg-blue-700">Add</button>
            </div>
          </form>
        ) : null}

        <div className="space-y-2 px-5 pb-5 pt-3">
          {d.onboardings.length ? d.onboardings.map((o) => (
            <div key={o.id} className="rounded-lg border border-slate-200">
              <button onClick={() => setOpen(open === o.id ? null : o.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <Avatar name={o.candidateName} size={38} />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-800">{o.candidateName}</div>
                  <div className="text-xs text-slate-400">{o.role} · {o.department} · starts {fmt(o.startDate)}</div>
                </div>
                <div className="hidden w-40 sm:block">
                  <div className="h-2 rounded-full bg-slate-100">
                    <div className="h-2 rounded-full bg-blue-600" style={{ width: `${o.progress}%` }} />
                  </div>
                </div>
                <Badge tone={o.status === 'completed' ? 'ok' : 'in_progress'} label={o.status === 'completed' ? 'Completed' : `${o.progress}%`} />
              </button>
              {open === o.id ? (
                <div className="grid grid-cols-1 gap-x-6 gap-y-1 border-t border-slate-100 px-4 py-3 sm:grid-cols-2">
                  {o.tasks.map((t) => (
                    <label key={t.id} className="flex cursor-pointer items-center gap-2 py-1 text-sm">
                      <input type="checkbox" checked={t.done} disabled={acting === t.id} onChange={() => toggle(t.id)} />
                      <span className={t.done ? 'text-slate-400 line-through' : 'text-slate-700'}>{t.task}</span>
                      <span className={`ml-auto text-[10px] uppercase ${catColor[t.category]}`}>{t.category}</span>
                    </label>
                  ))}
                </div>
              ) : null}
            </div>
          )) : <p className="py-4 text-sm text-slate-400">No onboarding journeys yet — start one above.</p>}
        </div>
      </Card>
    </div>
  )
}
