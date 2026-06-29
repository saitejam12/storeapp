import { createFileRoute } from '@tanstack/react-router'
import { Mail, MapPin, Briefcase, CalendarDays, BadgeCheck, Wallet } from 'lucide-react'
import { getMyProfile } from '#/server/auth'
import { Card, CardHeader, Badge } from '#/components/ui'
import { ROLE_LABEL } from '#/lib/roles'
import type { Role } from '#/lib/roles'

export const Route = createFileRoute('/_app/me')({
  loader: async () => getMyProfile(),
  component: MyProfile,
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

function MyProfile() {
  const data = Route.useLoaderData()
  if (!data?.user) return <div className="text-slate-500">No profile found.</div>

  const { user, employee } = data
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <Card className="p-6 text-center">
        <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-blue-600 text-2xl font-semibold text-white">
          {initials}
        </div>
        <div className="mt-4 text-lg font-bold text-slate-900">{user.name}</div>
        <div className="text-sm text-slate-500">
          {employee?.designation ?? ROLE_LABEL[user.role as Role]}
        </div>
        <div className="mt-3 flex justify-center gap-2">
          <Badge tone="info" label={ROLE_LABEL[user.role as Role]} />
          {employee ? <Badge tone="ok" label={employee.department} /> : null}
        </div>
      </Card>

      <Card className="lg:col-span-2">
        <CardHeader title="Profile details" />
        {employee ? (
          <div className="grid grid-cols-1 gap-x-8 px-5 pb-4 sm:grid-cols-2">
            <Field icon={<Mail size={16} />} label="Email" value={user.email} />
            <Field icon={<Briefcase size={16} />} label="Department" value={employee.department} />
            <Field icon={<MapPin size={16} />} label="Location" value={employee.location} />
            <Field
              icon={<BadgeCheck size={16} />}
              label="Employment type"
              value={employee.employmentType}
            />
            <Field
              icon={<CalendarDays size={16} />}
              label="Date of joining"
              value={new Date(employee.dateOfJoining).toLocaleDateString('en-US', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
            />
            <Field
              icon={<BadgeCheck size={16} />}
              label="Status"
              value={statusLabel[employee.status] ?? employee.status}
            />
            <Field
              icon={<Wallet size={16} />}
              label="Leave balance"
              value={`${employee.leaveBalance} days`}
            />
            <Field
              icon={<BadgeCheck size={16} />}
              label="Performance rating"
              value={`${employee.performanceRating} / 5`}
            />
          </div>
        ) : (
          <div className="px-5 pb-6 text-sm text-slate-500">
            This account ({user.email}) is not linked to an employee record. As{' '}
            {ROLE_LABEL[user.role as Role]}, you have full administrative access via the
            sidebar.
          </div>
        )}
      </Card>
    </div>
  )
}
