import { Link, useRouterState } from '@tanstack/react-router'
import type { ReactNode } from 'react'
import { useState, useEffect } from 'react'
import {
  LayoutDashboard,
  Users,
  Briefcase,
  Clock,
  TrendingDown,
  FileText,
  Download,
  Bell,
  Settings,
  HelpCircle,
  Printer,
  Contact,
  Heart,
  Network,
  UserCircle,
  LogOut,
  CalendarClock,
  CalendarDays,
  Receipt,
  Wallet,
  ClipboardList,
  LayoutGrid,
  Menu,
  X,
} from 'lucide-react'
import { logout } from '#/server/auth'
import type { SessionUser } from '#/server/auth'
import { ROLE_LABEL } from '#/lib/roles'
import type { Role } from '#/lib/roles'

type NavItem = {
  to: string
  label: string
  icon: ReactNode
  roles: Array<Role>
}

const ALL: Array<Role> = ['employee', 'manager', 'hr', 'admin']

const analytics: Array<NavItem> = [
  {
    to: '/',
    label: 'Executive overview',
    icon: <LayoutDashboard size={16} />,
    roles: ['hr', 'admin'],
  },
  {
    to: '/workforce',
    label: 'Workforce intelligence',
    icon: <Users size={16} />,
    roles: ['hr', 'admin'],
  },
  {
    to: '/talent',
    label: 'Talent acquisition',
    icon: <Briefcase size={16} />,
    roles: ['hr', 'admin'],
  },
  {
    to: '/attendance',
    label: 'Attendance & leave',
    icon: <Clock size={16} />,
    roles: ['hr', 'admin', 'manager'],
  },
  {
    to: '/attrition',
    label: 'Attrition & retention',
    icon: <TrendingDown size={16} />,
    roles: ['hr', 'admin'],
  },
  {
    to: '/reports',
    label: 'Reports hub',
    icon: <FileText size={16} />,
    roles: ['hr', 'admin'],
  },
]
const people: Array<NavItem> = [
  {
    to: '/directory',
    label: 'Employee directory',
    icon: <Contact size={16} />,
    roles: ALL,
  },
  {
    to: '/engagement',
    label: 'Engagement',
    icon: <Heart size={16} />,
    roles: ALL,
  },
  {
    to: '/hiring',
    label: 'Hiring',
    icon: <Briefcase size={16} />,
    roles: ['manager', 'hr', 'admin'],
  },
  {
    to: '/onboarding',
    label: 'Onboarding',
    icon: <ClipboardList size={16} />,
    roles: ['manager', 'hr', 'admin'],
  },
  {
    to: '/org',
    label: 'Org structure',
    icon: <Network size={16} />,
    roles: ALL,
  },
]
const workplace: Array<NavItem> = [
  {
    to: '/time',
    label: 'Time tracking',
    icon: <CalendarClock size={16} />,
    roles: ALL,
  },
  {
    to: '/leave',
    label: 'Leave management',
    icon: <CalendarDays size={16} />,
    roles: ALL,
  },
  {
    to: '/expenses',
    label: 'Expenses',
    icon: <Receipt size={16} />,
    roles: ALL,
  },
  {
    to: '/payroll',
    label: 'Payroll',
    icon: <Wallet size={16} />,
    roles: ['hr', 'admin'],
  },
]
const management: Array<NavItem> = [
  {
    to: '/export',
    label: 'Export center',
    icon: <Download size={16} />,
    roles: ['hr', 'admin'],
  },
  {
    to: '/alerts',
    label: 'Alerts & notifications',
    icon: <Bell size={16} />,
    roles: ['hr', 'admin', 'manager'],
  },
]
const selfNav: Array<NavItem> = [
  {
    to: '/portal',
    label: 'My workspace',
    icon: <LayoutGrid size={16} />,
    roles: ALL,
  },
  {
    to: '/me',
    label: 'My profile',
    icon: <UserCircle size={16} />,
    roles: ALL,
  },
]
const footerNav: Array<NavItem> = [
  {
    to: '/settings',
    label: 'Settings',
    icon: <Settings size={16} />,
    roles: ['hr', 'admin'],
  },
  { to: '/help', label: 'Help', icon: <HelpCircle size={16} />, roles: ALL },
]

const titles: Record<string, string> = {
  '/': 'Executive overview',
  '/workforce': 'Workforce intelligence',
  '/talent': 'Talent acquisition',
  '/attendance': 'Attendance & leave',
  '/attrition': 'Attrition & retention',
  '/reports': 'Reports hub',
  '/directory': 'Employee directory',
  '/engagement': 'Engagement',
  '/hiring': 'Hiring',
  '/onboarding': 'Employee onboarding',
  '/org': 'Org structure',
  '/time': 'Attendance & time tracking',
  '/leave': 'Leave management',
  '/expenses': 'Expense & reimbursement',
  '/payroll': 'Payroll management',
  '/export': 'Export center',
  '/alerts': 'Alerts & notifications',
  '/portal': 'My workspace',
  '/me': 'My profile',
  '/settings': 'Settings',
  '/help': 'Help',
}

const showTabsOn = new Set([
  '/',
  '/workforce',
  '/talent',
  '/attendance',
  '/attrition',
  '/reports',
])

function NavLink({ item, active }: { item: NavItem; active: boolean }) {
  return (
    <Link
      to={item.to}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition-colors ${
        active
          ? 'bg-blue-600/20 font-medium text-white'
          : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
      }`}
    >
      <span className={active ? 'text-blue-300' : 'text-slate-500'}>
        {item.icon}
      </span>
      {item.label}
    </Link>
  )
}

function Section({
  label,
  items,
  role,
  pathname,
}: {
  label?: string
  items: Array<NavItem>
  role: Role
  pathname: string
}) {
  const visible = items.filter((i) => i.roles.includes(role))
  if (!visible.length) return null
  return (
    <>
      {label ? (
        <div className="px-3 pb-1 pt-4 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
          {label}
        </div>
      ) : null}
      {visible.map((it) => (
        <NavLink key={it.to} item={it} active={pathname === it.to} />
      ))}
    </>
  )
}

async function handleLogout() {
  await logout()
  window.location.href = '/login'
}

export function Shell({
  user,
  children,
}: {
  user: SessionUser
  children: ReactNode
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname })
  const role = user.role
  const title = titles[pathname] ?? 'PeopleOS'
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
  const visibleTabs = analytics.filter((i) => i.roles.includes(role))
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  useEffect(() => {
    setMobileMenuOpen(false)
  }, [pathname])

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 md:flex-row">
      <aside className="hidden w-60 flex-col bg-slate-900 print:hidden md:flex md:fixed md:inset-y-0 md:left-0">
        <div className="px-5 py-5">
          <div className="text-lg font-bold text-white">PeopleOS</div>
          <div className="text-[11px] text-slate-500">
            HR Suite · FY 2026–27
          </div>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3">
          <Section
            label="Analytics"
            items={analytics}
            role={role}
            pathname={pathname}
          />
          <Section
            label="People"
            items={people}
            role={role}
            pathname={pathname}
          />
          <Section
            label="Workplace"
            items={workplace}
            role={role}
            pathname={pathname}
          />
          <Section
            label="Management"
            items={management}
            role={role}
            pathname={pathname}
          />
          <Section
            label="Personal"
            items={selfNav}
            role={role}
            pathname={pathname}
          />
        </nav>
        <div className="space-y-1 border-t border-white/5 px-3 py-2">
          <Section items={footerNav} role={role} pathname={pathname} />
        </div>
        {/* user menu */}
        <div className="flex items-center gap-3 border-t border-white/5 px-4 py-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-medium text-slate-200">
              {user.name}
            </div>
            <div className="text-[11px] text-slate-500">{ROLE_LABEL[role]}</div>
          </div>
          <button
            onClick={handleLogout}
            title="Sign out"
            className="rounded-md p-1.5 text-slate-400 hover:bg-white/5 hover:text-red-400"
          >
            <LogOut size={16} />
          </button>
        </div>
      </aside>

      <main className="flex flex-1 flex-col md:ml-60 print:ml-0">
        <header className="border-b border-slate-200 bg-white print:px-2">
          <div className="px-7 pt-5 pb-2">
            <div className="flex items-start justify-between gap-4">
              <div className="mb-2 flex-1">
                <div className="">
                  <div className="text-xl font-bold text-Black">PeopleOS</div>
                  <div className="text-[11px] text-slate-500">
                    HR Suite · FY 2026–27
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                  className="flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
                  title="Toggle menu"
                >
                  {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
              </div>
            </div>
          </div>

          {mobileMenuOpen && (
            <nav className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
              <div className="space-y-1">
                <div className="mt-3 flex items-center gap-3 border-b border-slate-200 pb-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-semibold text-white">
                    {initials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-medium text-slate-900">
                      {user.name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {ROLE_LABEL[role]}
                    </div>
                  </div>
                  <button
                    onClick={handleLogout}
                    title="Sign out"
                    className="rounded-md p-1.5 text-slate-600 hover:bg-slate-100 hover:text-red-400"
                  >
                    <LogOut size={16} />
                  </button>
                </div>
                <Section
                  label="Analytics"
                  items={analytics}
                  role={role}
                  pathname={pathname}
                />
                <Section
                  label="People"
                  items={people}
                  role={role}
                  pathname={pathname}
                />
                <Section
                  label="Workplace"
                  items={workplace}
                  role={role}
                  pathname={pathname}
                />
                <Section
                  label="Management"
                  items={management}
                  role={role}
                  pathname={pathname}
                />
                <Section
                  label="Personal"
                  items={selfNav}
                  role={role}
                  pathname={pathname}
                />
              </div>
              <div className="mt-3 space-y-1 border-t border-slate-200 pt-3">
                <Section items={footerNav} role={role} pathname={pathname} />
              </div>
            </nav>
          )}
        </header>

        <div className="flex-1 p-5 print:p-2">
          <div className="mb-5 md:hidden">
            <h2 className="text-[24px] font-bold text-slate-900">{title}</h2>
          </div>
          {children}
        </div>
      </main>
    </div>
  )
}
