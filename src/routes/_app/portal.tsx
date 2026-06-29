import { createFileRoute, Link, useRouter } from '@tanstack/react-router'
import { useState } from 'react'
import {
  Clock,
  CalendarDays,
  Receipt,
  Wallet,
  UserCircle,
  LogIn,
  LogOut,
  ArrowRight,
  Megaphone,
} from 'lucide-react'
import { getPortal } from '#/server/portal'
import { clockIn, clockOut } from '#/server/time'
import { Card, CardHeader, Avatar, Badge } from '#/components/ui'
import { requireRole } from '#/lib/guard'

export const Route = createFileRoute('/_app/portal')({
  beforeLoad: ({ context }) => requireRole(context.user, ['employee', 'manager', 'hr', 'admin']),
  loader: async () => getPortal(),
  component: Portal,
})

const fmtTime = (t: string | null) =>
  t ? new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '—'
const rupee = (a: number) => `₹${a.toLocaleString('en-IN')}`

function Tile({ to, icon, label, value, hint }: { to: string; icon: React.ReactNode; label: string; value: string; hint: string }) {
  return (
    <Link to={to}>
      <Card className="flex h-full flex-col p-4 transition-shadow hover:shadow-md">
        <div className="flex items-center justify-between">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-slate-500">{icon}</span>
          <ArrowRight size={15} className="text-slate-300" />
        </div>
        <div className="mt-3 text-lg font-bold text-slate-900">{value}</div>
        <div className="text-sm font-medium text-slate-700">{label}</div>
        <div className="text-xs text-slate-400">{hint}</div>
      </Card>
    </Link>
  )
}

function Portal() {
  const d = Route.useLoaderData()
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  if (!d) return null

  if (!d.hasProfile) {
    return (
      <Card className="p-6">
        <div className="text-lg font-bold text-slate-900">Welcome, {d.name}</div>
        <p className="mt-2 text-sm text-slate-500">
          You’re signed in as <b>{d.role}</b>. This account isn’t linked to an employee
          record, so personal self-service widgets aren’t available — use the sidebar to manage the organisation.
        </p>
      </Card>
    )
  }

  const clockedIn = d.today?.status === 'active'
  const completed = d.today?.status === 'completed'
  async function toggle() {
    setBusy(true)
    if (clockedIn) await clockOut()
    else await clockIn()
    setBusy(false)
    router.invalidate()
  }

  return (
    <div className="space-y-5">
      {/* greeting + clock */}
      <Card className="flex flex-col items-start gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={d.name} size={56} />
          <div>
            <div className="text-lg font-bold text-slate-900">Welcome back, {d.name.split(' ')[0]}</div>
            <div className="text-sm text-slate-500">
              {d.employee.designation} · {d.employee.department} · {d.employee.location}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right">
            <div className="text-[11px] uppercase tracking-wide text-slate-400">Today</div>
            <div className="text-sm font-semibold text-slate-700">
              {clockedIn ? `In since ${fmtTime(d.today!.clockIn)}` : completed ? `${d.today!.hours} hrs logged` : 'Not clocked in'}
            </div>
          </div>
          <button
            onClick={toggle}
            disabled={busy || completed}
            className={`flex items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium text-white disabled:opacity-60 ${
              clockedIn ? 'bg-red-500 hover:bg-red-600' : 'bg-emerald-600 hover:bg-emerald-700'
            }`}
          >
            {clockedIn ? <LogOut size={16} /> : <LogIn size={16} />}
            {completed ? 'Done for today' : clockedIn ? 'Clock out' : 'Clock in'}
          </button>
        </div>
      </Card>

      {/* quick tiles */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Tile to="/leave" icon={<CalendarDays size={17} />} label="Leave balance" value={`${d.employee.leaveBalance} days`} hint={`${d.pendingLeave} pending request(s)`} />
        <Tile to="/time" icon={<Clock size={17} />} label="Time tracking" value={completed ? `${d.today!.hours} hrs` : clockedIn ? 'Active' : '—'} hint="Today’s hours" />
        <Tile to="/expenses" icon={<Receipt size={17} />} label="Expenses" value={rupee(d.expensePending)} hint={`${rupee(d.expenseReimbursed)} reimbursed`} />
        <Tile to="/payroll" icon={<Wallet size={17} />} label="Latest payslip" value={d.latestPayslip ? rupee(d.latestPayslip.net) : '—'} hint={d.latestPayslip ? d.latestPayslip.period : 'No payslip yet'} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader title="Quick actions" />
          <div className="grid grid-cols-2 gap-3 px-5 pb-5 sm:grid-cols-4">
            {[
              { to: '/leave', icon: <CalendarDays size={18} />, label: 'Apply leave' },
              { to: '/expenses', icon: <Receipt size={18} />, label: 'Claim expense' },
              { to: '/directory', icon: <UserCircle size={18} />, label: 'Directory' },
              { to: '/me', icon: <UserCircle size={18} />, label: 'My profile' },
            ].map((a) => (
              <Link key={a.label} to={a.to} className="flex flex-col items-center gap-2 rounded-lg border border-slate-200 p-4 text-center text-sm text-slate-600 hover:border-blue-300 hover:bg-blue-50">
                <span className="text-blue-500">{a.icon}</span>
                {a.label}
              </Link>
            ))}
          </div>
        </Card>

        <Card>
          <CardHeader title="Announcements" />
          <div className="divide-y divide-slate-100 px-5 pb-3">
            {d.announcements.map((a, i) => (
              <div key={i} className="flex items-start gap-2 py-3">
                <Megaphone size={15} className="mt-0.5 text-blue-500" />
                <div>
                  <div className="text-sm font-medium text-slate-800">{a.title}</div>
                  <Badge tone="info" label={a.category} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
