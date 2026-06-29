import { createFileRoute, redirect, useNavigate } from '@tanstack/react-router'
import { useState } from 'react'
import { ShieldCheck, LogIn, Loader2 } from 'lucide-react'
import { login, getCurrentUser } from '#/server/auth'
import { landingFor } from '#/lib/roles'

export const Route = createFileRoute('/login')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (user) throw redirect({ to: landingFor(user.role) })
  },
  component: LoginPage,
})

const demoAccounts = [
  { role: 'Admin', email: 'admin@peopleos.co', password: 'admin123' },
  { role: 'HR', email: 'hr@peopleos.co', password: 'hr123' },
  { role: 'Manager', email: 'manager@peopleos.co', password: 'manager123' },
  { role: 'Employee', email: 'employee@peopleos.co', password: 'employee123' },
]

function LoginPage() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('admin@peopleos.co')
  const [password, setPassword] = useState('admin123')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const res = await login({ data: { email, password } })
    setBusy(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    navigate({ to: landingFor(res.user.role) })
  }

  return (
    <div className="flex min-h-screen bg-slate-50">
      {/* brand panel */}
      <div className="hidden w-1/2 flex-col justify-between bg-slate-900 p-12 text-white lg:flex">
        <div>
          <div className="text-2xl font-bold">PeopleOS</div>
          <div className="text-sm text-slate-400">HR Analytics Suite · FY 2025–26</div>
        </div>
        <div>
          <h2 className="text-3xl font-bold leading-tight">
            Everything your people team needs, in one place.
          </h2>
          <p className="mt-4 max-w-md text-slate-400">
            Analytics, attendance, hiring, engagement and org structure —
            role-based access for employees, managers, HR and admins.
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-500">
          <ShieldCheck size={14} /> Secure session · Neon PostgreSQL
        </div>
      </div>

      {/* form panel */}
      <div className="flex w-full items-center justify-center p-6 lg:w-1/2">
        <div className="w-full max-w-sm">
          <h1 className="text-2xl font-bold text-slate-900">Sign in</h1>
          <p className="mt-1 text-sm text-slate-500">Welcome back. Enter your credentials.</p>

          <form onSubmit={submit} className="mt-6 space-y-4">
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-slate-700">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>
            {error ? (
              <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</div>
            ) : null}
            <button
              type="submit"
              disabled={busy}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 py-2.5 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <LogIn size={16} />}
              Sign in
            </button>
          </form>

          <div className="mt-8">
            <div className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
              Demo accounts
            </div>
            <div className="grid grid-cols-2 gap-2">
              {demoAccounts.map((a) => (
                <button
                  key={a.email}
                  onClick={() => {
                    setEmail(a.email)
                    setPassword(a.password)
                    setError('')
                  }}
                  className="rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-blue-300 hover:bg-blue-50"
                >
                  <div className="font-medium text-slate-700">{a.role}</div>
                  <div className="text-slate-400">{a.email}</div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
