import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import DashboardCard from '../../components/DashboardCard'
import EmptySectionState from '../../components/EmptySectionState'
import TaskStatusBadge from '../../components/TaskStatusBadge'
import { useAuth } from '../../hooks/useAuth'
import { verifyRoleAccess } from '../../services/authService'
import { getVolunteerTasks } from '../../services/volunteerService'

function VolunteerDashboard() {
  const { user } = useAuth()
  const [rbacStatus, setRbacStatus] = useState('verifying')
  const [rbacMessage, setRbacMessage] = useState('')
  const [tasks, setTasks] = useState([])
  const [loadingTasks, setLoadingTasks] = useState(true)
  const [tasksError, setTasksError] = useState(null)

  useEffect(() => {
    let active = true
    verifyRoleAccess('volunteer')
      .then((res) => {
        if (!active) return
        setRbacStatus('verified')
        setRbacMessage(res.message)
      })
      .catch((err) => {
        if (!active) return
        setRbacStatus('error')
        setRbacMessage(err.message || 'Unable to verify role access.')
      })

    getVolunteerTasks()
      .then((data) => {
        if (!active) return
        setTasks(data)
        setTasksError(null)
      })
      .catch((err) => {
        if (!active) return
        setTasksError(err.message || 'Unable to load assigned tasks.')
      })
      .finally(() => {
        if (!active) return
        setLoadingTasks(false)
      })

    return () => {
      active = false
    }
  }, [])

  const assignedCount = tasks.filter((t) => t.status === 'assigned').length
  const inTransitCount = tasks.filter((t) => t.status === 'collected').length
  const deliveredCount = tasks.filter((t) => t.status === 'delivered').length
  const recentTasks = tasks.slice(0, 3)

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-200/60 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Volunteer Workspace
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              Welcome back{user?.full_name ? `, ${user.full_name}` : ''}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">
              View your assigned pickup routes, collect surplus food safely before
              deadlines, and confirm deliveries to partner NGOs.
            </p>
          </div>

          <Link
            to="/volunteer/tasks"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
          >
            <span>View My Tasks</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          {rbacStatus === 'verifying' && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-stone-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
              <span>Verifying volunteer permissions...</span>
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

      {tasksError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{tasksError}</span>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          title="Assigned Tasks"
          value={loadingTasks ? '—' : assignedCount}
          subtitle="Tasks assigned to you and awaiting pickup."
          icon={Truck}
        />
        <DashboardCard
          title="In Transit"
          value={loadingTasks ? '—' : inTransitCount}
          subtitle="Collected donations currently en route to NGOs."
          icon={Clock}
        />
        <DashboardCard
          title="Completed Deliveries"
          value={loadingTasks ? '—' : deliveredCount}
          subtitle="Deliveries confirmed as completed."
          icon={CheckCircle2}
        />
      </section>

      {loadingTasks ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-10 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-4 w-4 animate-spin text-amber-700" />
          <span>Loading assigned tasks...</span>
        </div>
      ) : recentTasks.length === 0 ? (
        <EmptySectionState
          icon={Truck}
          title="No delivery tasks assigned yet"
          description="When an administrator assigns a pickup and delivery task to you, it will appear here."
          badge="Empty State"
        />
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <h3 className="text-base font-semibold text-stone-900">
              Recent Assigned Tasks
            </h3>
            <Link
              to="/volunteer/tasks"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              View all ({tasks.length})
            </Link>
          </div>

          <div className="divide-y divide-stone-100">
            {recentTasks.map((task) => (
              <div
                key={task.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <Link
                    to={`/volunteer/tasks/${task.id}`}
                    className="text-sm font-semibold text-stone-900 hover:text-amber-700"
                  >
                    {task.food_name} ({task.quantity} {task.quantity_unit})
                  </Link>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-600">
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-amber-700" />
                      {task.pickup_address} → {task.delivery_address}
                    </span>
                    <span>•</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="h-3.5 w-3.5 text-amber-700" />
                      {new Date(task.collection_deadline).toLocaleString()}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <TaskStatusBadge status={task.status} />
                  <Link
                    to={`/volunteer/tasks/${task.id}`}
                    className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                  >
                    Details
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default VolunteerDashboard
