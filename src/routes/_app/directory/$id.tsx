import { createFileRoute, Link } from '@tanstack/react-router'
import {
  ArrowLeft,
  Mail,
  MapPin,
  Briefcase,
  CalendarDays,
  Star,
  Users,
  Award,
} from 'lucide-react'
import { getEmployee } from '#/server/people'
import { Card, CardHeader, Avatar, Badge } from '#/components/ui'
import { requireRole } from '#/lib/guard'

export const Route = createFileRoute('/_app/directory/$id')({
  beforeLoad: ({ context }) =>
    requireRole(context.user, ['employee', 'manager', 'hr', 'admin']),
  loader: async ({ params }) => getEmployee({ data: Number(params.id) }),
  component: EmployeeProfile,
})

const statusLabel: Record<string, string> = {
  active: 'Active',
  on_leave: 'On leave',
  notice: 'Notice period',
}

function Field({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-3 py-3">
      <span className="text-slate-400">{icon}</span>
      <div>
        <div className="text-[11px] uppercase tracking-wide text-slate-400">{label}</div>
        <div className="text-sm font-medium text-slate-700">{value}</div>
      </div>
    </div>
  )
}

function EmployeeProfile() {
  const data = Route.useLoaderData()
  if (!data?.employee) {
    return (
      <div>
        <Link to="/directory" className="text-sm text-blue-600">← Back to directory</Link>
        <p className="mt-4 text-slate-500">Employee not found.</p>
      </div>
    )
  }
  const { employee: e, manager, reports, kudos } = data

  return (
    <div className="space-y-5">
      <Link to="/directory" className="inline-flex items-center gap-1 text-sm text-blue-600 hover:underline">
        <ArrowLeft size={15} /> Back to directory
      </Link>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <Card className="p-6 text-center">
          <div className="flex justify-center">
            <Avatar name={e.name} size={84} />
          </div>
          <div className="mt-4 text-lg font-bold text-slate-900">{e.name}</div>
          <div className="text-sm text-slate-500">{e.designation}</div>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <Badge tone="info" label={e.department} />
            <Badge
              tone={e.status === 'active' ? 'ok' : e.status === 'notice' ? 'alert' : 'warn'}
              label={statusLabel[e.status] ?? e.status}
            />
            {e.flightRisk !== 'none' ? <Badge tone={e.flightRisk} /> : null}
          </div>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Details" />
          <div className="grid grid-cols-1 gap-x-8 px-5 pb-4 sm:grid-cols-2">
            <Field icon={<Mail size={16} />} label="Email" value={e.email} />
            <Field icon={<MapPin size={16} />} label="Location" value={e.location} />
            <Field icon={<Briefcase size={16} />} label="Employment type" value={e.employmentType} />
            <Field
              icon={<CalendarDays size={16} />}
              label="Date of joining"
              value={new Date(e.dateOfJoining).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            />
            <Field icon={<Star size={16} />} label="Performance rating" value={`${e.performanceRating} / 5`} />
            <Field
              icon={<Users size={16} />}
              label="Reports to"
              value={manager ? manager.name : '—'}
            />
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader title="Direct reports" hint={`${reports.length}`} />
          <div className="px-5 pb-4">
            {reports.length ? (
              <div className="divide-y divide-slate-100">
                {reports.map((r) => (
                  <Link
                    key={r.id}
                    to="/directory/$id"
                    params={{ id: String(r.id) }}
                    className="flex items-center gap-3 py-2.5 hover:opacity-80"
                  >
                    <Avatar name={r.name} size={34} />
                    <div>
                      <div className="text-sm font-medium text-slate-700">{r.name}</div>
                      <div className="text-xs text-slate-400">{r.designation}</div>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-3 text-sm text-slate-400">No direct reports.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader title="Recognition received" hint={`${kudos.length}`} />
          <div className="px-5 pb-4">
            {kudos.length ? (
              <div className="space-y-3">
                {kudos.map((k) => (
                  <div key={k.id} className="rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Award size={13} className="text-amber-500" />
                      <span className="font-medium text-slate-700">{k.fromName}</span>
                      <span className="rounded-full bg-white px-2 py-0.5 text-[10px] capitalize text-slate-500 ring-1 ring-slate-200">
                        {k.value}
                      </span>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-600">{k.message}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-3 text-sm text-slate-400">No recognition yet.</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  )
}
