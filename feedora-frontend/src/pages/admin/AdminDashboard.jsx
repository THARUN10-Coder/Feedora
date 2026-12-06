import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  Package,
  ShieldCheck,
  Truck,
  Users,
} from 'lucide-react'
import DashboardCard from '../../components/DashboardCard'
import EmptySectionState from '../../components/EmptySectionState'
import { useAuth } from '../../hooks/useAuth'
import { getAdminDashboard } from '../../services/adminService'
import { verifyRoleAccess } from '../../services/authService'

function AdminDashboard() {
  const { user } = useAuth()
  const [rbacStatus, setRbacStatus] = useState('verifying')
  const [rbacMessage, setRbacMessage] = useState('')
  const [stats, setStats] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let active = true
    verifyRoleAccess('admin')
      .then((res) => {
        if (!active) return
        setRbacStatus('verified')
        setRbacMessage(res.message)
      })
      .catch((err) => {
        if (!active) return
        setRbacStatus('error')
        setRbacMessage(err.message || 'Unable to verify admin permissions.')
      })

    getAdminDashboard()
      .then((data) => {
        if (!active) return
        setStats(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load dashboard statistics.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-200/60 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admin Workspace
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              Welcome back{user?.full_name ? `, ${user.full_name}` : ''}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">
              Monitor live platform metrics, govern user accounts, oversee
              donations, and review NGO requests with audited controls.
            </p>
          </div>

          <Link
            to="/admin/users"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
          >
            <span>Manage Users</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          {rbacStatus === 'verifying' && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-stone-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
              <span>Verifying admin permissions...</span>
            </div>
          )}
          {rbacStatus === 'verified' && (
            <div className="inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-700" />
              <span>{rbacMessage}</span>
            </div>
          )}
          {rbacStatus === 'error' && (
            <div className="inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
              <span>{rbacMessage}</span>
            </div>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <DashboardCard
          title="Registered Users"
          value={loading || !stats ? '—' : stats.total_users}
          subtitle={
            stats
              ? `${stats.active_users} active • ${stats.inactive_users} inactive`
              : 'Loading user metrics...'
          }
          icon={Users}
          action={
            <Link
              to="/admin/users"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              Manage users →
            </Link>
          }
        />

        <DashboardCard
          title="Total Donations"
          value={loading || !stats ? '—' : stats.total_donations}
          subtitle={
            stats
              ? `${stats.completed_donations} completed (delivered)`
              : 'Loading donation metrics...'
          }
          icon={Package}
          action={
            <Link
              to="/admin/donations"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              Manage donations →
            </Link>
          }
        />

        <DashboardCard
          title="Donation Requests"
          value={loading || !stats ? '—' : stats.total_requests}
          subtitle={
            stats
              ? `${stats.requests_by_status.pending ?? 0} pending • ${stats.requests_by_status.approved ?? 0} approved`
              : 'Loading request metrics...'
          }
          icon={ClipboardCheck}
          action={
            <Link
              to="/admin/requests"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              Manage requests →
            </Link>
          }
        />

        <DashboardCard
          title="Volunteer Tasks"
          value={loading || !stats ? '—' : stats.total_tasks}
          subtitle="Total delivery assignments created."
          icon={Truck}
        />
      </section>

      {stats && (
        <section className="grid gap-4 lg:grid-cols-3">
          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
            <h3 className="text-sm font-bold text-stone-900">Users by Role</h3>
            <dl className="mt-3 space-y-2 text-xs">
              {Object.entries(stats.users_by_role).map(([roleKey, count]) => (
                <div
                  key={roleKey}
                  className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2"
                >
                  <dt className="font-medium capitalize text-stone-600">
                    {roleKey}
                  </dt>
                  <dd className="font-bold text-stone-900">{count}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
            <h3 className="text-sm font-bold text-stone-900">
              Donations by Status
            </h3>
            <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
              {Object.entries(stats.donations_by_status).map(
                ([statusKey, count]) => (
                  <div
                    key={statusKey}
                    className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2"
                  >
                    <dt className="font-medium capitalize text-stone-600">
                      {statusKey}
                    </dt>
                    <dd className="font-bold text-stone-900">{count}</dd>
                  </div>
                ),
              )}
            </dl>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
            <h3 className="text-sm font-bold text-stone-900">
              Requests by Status
            </h3>
            <dl className="mt-3 space-y-2 text-xs">
              {Object.entries(stats.requests_by_status).map(
                ([statusKey, count]) => (
                  <div
                    key={statusKey}
                    className="flex items-center justify-between rounded-lg bg-[#FAF8F5] px-3 py-2"
                  >
                    <dt className="font-medium capitalize text-stone-600">
                      {statusKey}
                    </dt>
                    <dd className="font-bold text-stone-900">{count}</dd>
                  </div>
                ),
              )}
            </dl>
          </div>
        </section>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-10 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-4 w-4 animate-spin text-amber-700" />
          <span>Loading recent platform activity...</span>
        </div>
      ) : !stats || stats.recent_activity.length === 0 ? (
        <EmptySectionState
          icon={Activity}
          title="No platform activity recorded yet"
          description="Recent donations, NGO requests, and administrative audit events will appear here as activity occurs."
          badge="Empty State"
        />
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <div className="mb-4 flex items-center gap-2 border-b border-stone-100 pb-3">
            <Activity className="h-4 w-4 text-amber-700" />
            <h3 className="text-base font-semibold text-stone-900">
              Recent Platform Activity
            </h3>
          </div>

          <div className="divide-y divide-stone-100">
            {stats.recent_activity.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <div>
                  <p className="text-sm font-semibold text-stone-900">
                    {item.title}
                  </p>
                  <p className="text-xs text-stone-600">{item.description}</p>
                </div>
                <div className="flex items-center gap-2 text-xs text-stone-500">
                  {item.status && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold capitalize text-amber-900">
                      {item.status}
                    </span>
                  )}
                  <span>{new Date(item.timestamp).toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default AdminDashboard
