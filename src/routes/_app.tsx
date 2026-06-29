import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'
import { Shell } from '#/components/Shell'
import { getCurrentUser } from '#/server/auth'

export const Route = createFileRoute('/_app')({
  beforeLoad: async () => {
    const user = await getCurrentUser()
    if (!user) throw redirect({ to: '/login' })
    return { user }
  },
  component: Layout,
})

function Layout() {
  const { user } = Route.useRouteContext()
  return (
    <Shell user={user!}>
      <Outlet />
    </Shell>
  )
}
