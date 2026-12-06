import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
  CalendarClock,
  CheckCircle2,
  Eye,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  Truck,
} from 'lucide-react'
import EmptySectionState from '../../components/EmptySectionState'
import FoodSafetyBanner from '../../components/FoodSafetyBanner'
import TaskStatusBadge from '../../components/TaskStatusBadge'
import {
  getVolunteerTasks,
  markTaskCollected,
  markTaskDelivered,
} from '../../services/volunteerService'

const TASK_FILTERS = ['all', 'assigned', 'collected', 'delivered', 'cancelled']

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function VolunteerTasks() {
  const [tasks, setTasks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [processingTaskId, setProcessingTaskId] = useState(null)
  const [actionNotice, setActionNotice] = useState(null)
  const [snapshotTimeMs, setSnapshotTimeMs] = useState(() => Date.now())

  const loadTasks = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getVolunteerTasks()
      setTasks(data)
      setSnapshotTimeMs(Date.now())
    } catch (err) {
      setError(err.message || 'Unable to load your assigned tasks.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getVolunteerTasks()
      .then((data) => {
        if (!active) return
        setTasks(data)
        setSnapshotTimeMs(Date.now())
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load your assigned tasks.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleMarkCollected = async (taskId) => {
    if (processingTaskId) return
    setProcessingTaskId(taskId)
    setError(null)
    setActionNotice(null)
    try {
      const updated = await markTaskCollected(taskId)
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)))
      setActionNotice(
        `Marked "${updated.food_name}" as collected. Please proceed to delivery.`,
      )
    } catch (err) {
      setError(err.message || 'Unable to mark task as collected.')
    } finally {
      setProcessingTaskId(null)
    }
  }

  const handleMarkDelivered = async (taskId) => {
    if (processingTaskId) return
    setProcessingTaskId(taskId)
    setError(null)
    setActionNotice(null)
    try {
      const updated = await markTaskDelivered(taskId)
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)))
      setActionNotice(
        `Delivery completed for "${updated.food_name}". Thank you!`,
      )
    } catch (err) {
      setError(err.message || 'Unable to mark task as delivered.')
    } finally {
      setProcessingTaskId(null)
    }
  }

  const filteredTasks =
    statusFilter === 'all'
      ? tasks
      : tasks.filter((task) => task.status === statusFilter)

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading your assigned tasks...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            My Delivery Tasks
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Update pickup and delivery milestones before the collection deadline.
          </p>
        </div>

        <button
          type="button"
          onClick={loadTasks}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50 sm:self-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {actionNotice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{actionNotice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadTasks}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      <FoodSafetyBanner variant="recipient" compact />

      {tasks.length === 0 && !error ? (
        <EmptySectionState
          icon={Truck}
          title="No tasks assigned yet"
          description="You do not have any assigned food pickup or delivery tasks right now."
          badge="Empty State"
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {TASK_FILTERS.map((key) => {
              const count =
                key === 'all'
                  ? tasks.length
                  : tasks.filter((t) => t.status === key).length
              const active = statusFilter === key
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setStatusFilter(key)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-amber-200 hover:bg-amber-50 hover:text-stone-900'
                  }`}
                >
                  <span>{key}</span>
                  <span
                    className={`rounded-full px-1.5 text-[11px] ${
                      active
                        ? 'bg-amber-800 text-amber-100'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </div>

          {filteredTasks.length === 0 ? (
            <EmptySectionState
              icon={Truck}
              title={`No ${statusFilter} tasks`}
              description="Try selecting a different task status filter."
              badge="Filtered Empty State"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredTasks.map((task) => {
                const deadlineMs = new Date(task.collection_deadline).getTime()
                const isExpired =
                  !Number.isNaN(deadlineMs) && deadlineMs <= snapshotTimeMs
                const isBusy = processingTaskId === task.id

                return (
                  <article
                    key={task.id}
                    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                            {task.food_category}
                          </span>
                          <h3 className="mt-1.5 truncate text-base font-bold text-stone-900">
                            {task.food_name}
                          </h3>
                        </div>
                        <TaskStatusBadge status={task.status} />
                      </div>

                      <dl className="mt-4 space-y-2 border-t border-stone-100 pt-3 text-xs text-stone-600">
                        <div className="flex items-center gap-2">
                          <Package className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <dt className="sr-only">Quantity</dt>
                          <dd className="font-semibold text-stone-900">
                            {task.quantity} {task.quantity_unit}
                          </dd>
                        </div>

                        <div className="flex items-center gap-2">
                          <Building2 className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <dt className="sr-only">Recipient NGO</dt>
                          <dd>
                            Recipient: {task.ngo_organization || task.ngo_name}
                          </dd>
                        </div>

                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <dt className="sr-only">Pickup address</dt>
                          <dd>Pickup: {task.pickup_address}</dd>
                        </div>

                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                          <dt className="sr-only">Delivery address</dt>
                          <dd>Delivery: {task.delivery_address}</dd>
                        </div>

                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                            <dt className="sr-only">Collection deadline</dt>
                            <dd>
                              Deadline: {formatDateTime(task.collection_deadline)}
                            </dd>
                          </div>
                          {isExpired && task.status !== 'delivered' && (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                              Expired
                            </span>
                          )}
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
                      <Link
                        to={`/volunteer/tasks/${task.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-amber-200 hover:bg-amber-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </Link>

                      {!isExpired && task.status === 'assigned' && (
                        <button
                          type="button"
                          disabled={Boolean(processingTaskId)}
                          onClick={() => handleMarkCollected(task.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isBusy && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Mark as Collected
                        </button>
                      )}

                      {!isExpired && task.status === 'collected' && (
                        <button
                          type="button"
                          disabled={Boolean(processingTaskId)}
                          onClick={() => handleMarkDelivered(task.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {isBusy && (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          )}
                          Mark as Delivered
                        </button>
                      )}

                      {isExpired && task.status !== 'delivered' && (
                        <span className="text-xs font-medium text-rose-700">
                          Deadline passed — actions disabled
                        </span>
                      )}
                    </div>
                  </article>
                )
              })}
            </div>
          )}
        </>
      )}
    </div>
  )
}
