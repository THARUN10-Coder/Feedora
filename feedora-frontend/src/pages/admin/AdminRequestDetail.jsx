import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CheckCircle2,
  Loader2,
  Package,
  ShieldAlert,
  Truck,
} from 'lucide-react'
import AuditLogList from '../../components/AuditLogList'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import RequestStatusBadge from '../../components/RequestStatusBadge'
import {
  assignVolunteerTask,
  getAdminRequestById,
  getAdminUsers,
  interveneAdminRequest,
} from '../../services/adminService'

function AdminRequestDetail() {
  const { requestId } = useParams()
  const [detail, setDetail] = useState(null)
  const [volunteers, setVolunteers] = useState([])
  const [selectedVolunteerId, setSelectedVolunteerId] = useState('')
  const [deliveryAddress, setDeliveryAddress] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)

  const [interventionAction, setInterventionAction] = useState('cancel')
  const [reason, setReason] = useState('')
  const [showIntervention, setShowIntervention] = useState(false)
  const [isProcessing, setIsProcessing] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      getAdminRequestById(requestId),
      getAdminUsers({ role: 'volunteer', is_active: true, page_size: 50 }).catch(
        () => ({ items: [] }),
      ),
    ])
      .then(([reqDetail, volList]) => {
        if (!active) return
        setDetail(reqDetail)
        setVolunteers(volList.items || [])
        if (volList.items?.length) {
          setSelectedVolunteerId(volList.items[0].id)
        }
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load request details.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [requestId])

  const handleIntervene = async (e) => {
    e.preventDefault()
    if (reason.trim().length < 3 || isProcessing) return
    setIsProcessing(true)
    setError(null)
    setNotice(null)
    try {
      await interveneAdminRequest(requestId, {
        action: interventionAction,
        reason: reason.trim(),
      })
      const refreshed = await getAdminRequestById(requestId)
      setDetail(refreshed)
      setShowIntervention(false)
      setReason('')
      setNotice('Administrative intervention recorded cleanly.')
    } catch (err) {
      setError(err.message || 'Unable to perform intervention.')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleAssignVolunteer = async (e) => {
    e.preventDefault()
    if (!selectedVolunteerId || isProcessing) return
    setIsProcessing(true)
    setError(null)
    setNotice(null)
    try {
      await assignVolunteerTask({
        requestId,
        volunteerId: selectedVolunteerId,
        deliveryAddress,
      })
      const refreshed = await getAdminRequestById(requestId)
      setDetail(refreshed)
      setNotice('Volunteer assigned to this approved request.')
    } catch (err) {
      setError(err.message || 'Unable to assign volunteer.')
    } finally {
      setIsProcessing(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm text-stone-600">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading request details...</span>
      </div>
    )
  }

  if (error && !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Requests
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      </div>
    )
  }

  if (!detail) return null
  const req = detail.request
  const canIntervene =
    (req.status === 'pending' || req.status === 'approved') &&
    !['collected', 'delivered', 'cancelled'].includes(req.donation_status)
  const canAssignVolunteer =
    req.status === 'approved' &&
    req.donation_status === 'approved' &&
    !detail.has_volunteer_task

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/requests"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Requests
        </Link>

        {canIntervene && !showIntervention && (
          <button
            type="button"
            onClick={() => {
              setInterventionAction(
                req.status === 'pending' ? 'reject' : 'cancel',
              )
              setShowIntervention(true)
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <ShieldAlert className="h-4 w-4" />
            Admin Intervene
          </button>
        )}
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {showIntervention && (
        <form
          onSubmit={handleIntervene}
          className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5"
        >
          <h3 className="text-sm font-bold text-rose-900">
            Administrative Request Intervention
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            <select
              aria-label="Intervention action"
              value={interventionAction}
              onChange={(e) => setInterventionAction(e.target.value)}
              className="rounded-xl border border-rose-200 bg-white px-3 py-2 text-sm text-stone-900"
            >
              {req.status === 'pending' && (
                <option value="reject">Reject Request</option>
              )}
              <option value="cancel">Cancel Request</option>
            </select>
            <input
              type="text"
              required
              minLength={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Mandatory audit reason (min. 3 chars)"
              className="rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm text-stone-900 sm:col-span-2"
            />
          </div>
          <div className="mt-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={isProcessing || reason.trim().length < 3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {isProcessing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Intervention
            </button>
            <button
              type="button"
              onClick={() => setShowIntervention(false)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700"
            >
              Dismiss
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              {req.food_category}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-stone-900">
              {req.food_name}
            </h1>
          </div>
          <div className="flex items-center gap-2">
            <RequestStatusBadge status={req.status} />
            <DonationStatusBadge status={req.donation_status} />
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Building2 className="h-4 w-4 text-amber-700" />
              Requesting NGO
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {req.ngo_organization || req.ngo_name}
            </dd>
          </div>
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Package className="h-4 w-4 text-amber-700" />
              Donation &amp; Donor
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {req.quantity} {req.quantity_unit} • Donor: {req.donor_name}
            </dd>
          </div>
          {req.request_message && (
            <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 sm:col-span-2">
              <dt className="text-xs font-medium text-stone-500">
                Request Message
              </dt>
              <dd className="mt-1 text-sm text-stone-800">
                {req.request_message}
              </dd>
            </div>
          )}
        </dl>

        {detail.has_volunteer_task && (
          <div className="mt-5 flex items-center gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <Truck className="h-4 w-4 shrink-0 text-amber-700" />
            <span>
              Volunteer assigned:{' '}
              <strong>{detail.assigned_volunteer_name || 'Assigned'}</strong>{' '}
              (Task status: <strong className="capitalize">{detail.volunteer_task_status}</strong>)
            </span>
          </div>
        )}
      </div>

      {canAssignVolunteer && (
        <form
          onSubmit={handleAssignVolunteer}
          className="rounded-2xl border border-amber-200/70 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
        >
          <h2 className="text-base font-bold text-stone-900">
            Assign Volunteer for Pickup
          </h2>
          {volunteers.length === 0 ? (
            <p className="mt-2 text-sm text-stone-600">
              No active volunteer accounts are currently available.
            </p>
          ) : (
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <select
                aria-label="Select volunteer"
                value={selectedVolunteerId}
                onChange={(e) => setSelectedVolunteerId(e.target.value)}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900"
              >
                {volunteers.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.full_name} ({v.email})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={deliveryAddress}
                onChange={(e) => setDeliveryAddress(e.target.value)}
                placeholder="Delivery address (if NGO has none saved)"
                className="rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900"
              />
              <button
                type="submit"
                disabled={isProcessing}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                <Truck className="h-4 w-4" />
                Assign Volunteer
              </button>
            </div>
          )}
        </form>
      )}

      <AuditLogList logs={detail.audit_logs} />
    </div>
  )
}

export default AdminRequestDetail
