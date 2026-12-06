import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Lock,
  MapPin,
  Package,
  Truck,
} from 'lucide-react'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import FoodSafetyBanner from '../../components/FoodSafetyBanner'
import TaskStatusBadge from '../../components/TaskStatusBadge'
import {
  getVolunteerTaskById,
  markTaskCollected,
  markTaskDelivered,
} from '../../services/volunteerService'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function VolunteerTaskDetail() {
  const { taskId } = useParams()
  const [task, setTask] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [actionSuccess, setActionSuccess] = useState(null)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    let active = true
    getVolunteerTaskById(taskId)
      .then((data) => {
        if (!active) return
        setTask(data)
        setIsExpired(new Date(data.collection_deadline) <= new Date())
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load task details.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [taskId])

  const handleCollect = async () => {
    if (isUpdating) return
    setIsUpdating(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const updated = await markTaskCollected(taskId)
      setTask(updated)
      setActionSuccess('Task marked as collected. Proceed to delivery.')
    } catch (err) {
      setActionError(err.message || 'Unable to mark task as collected.')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDeliver = async () => {
    if (isUpdating) return
    setIsUpdating(true)
    setActionError(null)
    setActionSuccess(null)
    try {
      const updated = await markTaskDelivered(taskId)
      setTask(updated)
      setActionSuccess('Task marked as delivered successfully.')
    } catch (err) {
      setActionError(err.message || 'Unable to mark task as delivered.')
    } finally {
      setIsUpdating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading task details...</span>
      </div>
    )
  }

  if (error || !task) {
    return (
      <div className="space-y-4">
        <Link
          to="/volunteer/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Tasks
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <span>{error || 'Task not found.'}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/volunteer/tasks"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Tasks
        </Link>

        {!isExpired && task.status === 'assigned' && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={handleCollect}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUpdating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Truck className="h-4 w-4" />
            )}
            Mark as Collected
          </button>
        )}

        {!isExpired && task.status === 'collected' && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={handleDeliver}
            className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isUpdating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Mark as Delivered
          </button>
        )}
      </div>

      {actionSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{actionError}</span>
        </div>
      )}

      {isExpired && task.status !== 'delivered' && (
        <div className="flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <Lock className="h-4 w-4 shrink-0 text-rose-600" />
          <span>
            The collection deadline for this donation has passed. Status updates
            are locked.
          </span>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              {task.food_category}
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
              {task.food_name}
            </h1>
          </div>

          <div className="flex items-center gap-2">
            <TaskStatusBadge status={task.status} />
            <DonationStatusBadge status={task.donation_status} />
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Package className="h-4 w-4 text-amber-700" />
              Quantity
            </dt>
            <dd className="mt-1 text-base font-semibold text-stone-900">
              {task.quantity} {task.quantity_unit}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <CalendarClock className="h-4 w-4 text-amber-700" />
              Collection Deadline
            </dt>
            <dd className="mt-1 text-base font-semibold text-stone-900">
              {formatDateTime(task.collection_deadline)}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Clock className="h-4 w-4 text-amber-700" />
              Preparation Time
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {formatDateTime(task.preparation_time)}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Clock className="h-4 w-4 text-amber-700" />
              Packing Time
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {formatDateTime(task.packing_time)}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <MapPin className="h-4 w-4 text-amber-700" />
              Pickup Address
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {task.pickup_address}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <MapPin className="h-4 w-4 text-emerald-700" />
              Delivery Address
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {task.delivery_address}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 sm:col-span-2">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Building2 className="h-4 w-4 text-amber-700" />
              Recipient Organization
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {task.ngo_organization || task.ngo_name}
            </dd>
          </div>
        </dl>

        <div className="mt-6 grid gap-3 border-t border-stone-100 pt-5 text-xs text-stone-600 sm:grid-cols-3">
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-amber-700" />
            <span>Assigned: {formatDateTime(task.assigned_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-amber-700" />
            <span>Collected: {formatDateTime(task.collected_at)}</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-emerald-700" />
            <span>Delivered: {formatDateTime(task.delivered_at)}</span>
          </div>
        </div>
      </div>

      <FoodSafetyBanner variant="recipient" />
    </div>
  )
}

export default VolunteerTaskDetail
