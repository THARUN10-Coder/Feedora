import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Loader2,
  MapPin,
  Package,
  User,
  XCircle,
} from 'lucide-react'
import AuditLogList from '../../components/AuditLogList'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import RequestStatusBadge from '../../components/RequestStatusBadge'
import {
  cancelAdminDonation,
  getAdminDonationById,
} from '../../services/adminService'

const ADMIN_CANCELLABLE = new Set(['available', 'requested', 'approved'])

function AdminDonationDetail() {
  const { donationId } = useParams()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [showCancelForm, setShowCancelForm] = useState(false)
  const [reason, setReason] = useState('')
  const [isCancelling, setIsCancelling] = useState(false)

  useEffect(() => {
    let active = true
    getAdminDonationById(donationId)
      .then((data) => {
        if (!active) return
        setDetail(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load donation details.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [donationId])

  const handleCancelSubmit = async (e) => {
    e.preventDefault()
    if (reason.trim().length < 3 || isCancelling) return
    setIsCancelling(true)
    setError(null)
    setNotice(null)
    try {
      await cancelAdminDonation(donationId, reason.trim())
      const refreshed = await getAdminDonationById(donationId)
      setDetail(refreshed)
      setShowCancelForm(false)
      setReason('')
      setNotice('Donation cancelled and audit log recorded.')
    } catch (err) {
      setError(err.message || 'Unable to cancel donation.')
    } finally {
      setIsCancelling(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm text-stone-600">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading donation details...</span>
      </div>
    )
  }

  if (error && !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/donations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Donations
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
  const don = detail.donation
  const canCancel = ADMIN_CANCELLABLE.has(don.status)

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/donations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Donations
        </Link>

        {canCancel && !showCancelForm && (
          <button
            type="button"
            onClick={() => setShowCancelForm(true)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2 text-sm font-semibold text-rose-700 hover:bg-rose-100"
          >
            <XCircle className="h-4 w-4" />
            Cancel Donation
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

      {showCancelForm && (
        <form
          onSubmit={handleCancelSubmit}
          className="rounded-2xl border border-rose-200 bg-rose-50/60 p-5"
        >
          <h3 className="text-sm font-bold text-rose-900">
            Confirm Administrative Cancellation
          </h3>
          <p className="mt-1 text-xs text-rose-800">
            Provide an audit reason. Related records will be preserved for history.
          </p>
          <input
            type="text"
            required
            minLength={3}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason for cancelling this donation (min. 3 characters)"
            className="mt-3 w-full rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm text-stone-900 focus:border-rose-500 focus:outline-none"
          />
          <div className="mt-3 flex items-center gap-2">
            <button
              type="submit"
              disabled={isCancelling || reason.trim().length < 3}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
            >
              {isCancelling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Confirm Cancellation
            </button>
            <button
              type="button"
              onClick={() => setShowCancelForm(false)}
              className="rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-700"
            >
              Keep Donation
            </button>
          </div>
        </form>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              {don.food_category}
            </span>
            <h1 className="mt-2 text-2xl font-bold text-stone-900">
              {don.food_name}
            </h1>
          </div>
          <DonationStatusBadge status={don.status} />
        </div>

        <p className="mt-4 text-sm text-stone-700">{don.description}</p>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <User className="h-4 w-4 text-amber-700" />
              Donor
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {don.donor_organization || don.donor_name}
            </dd>
          </div>
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Package className="h-4 w-4 text-amber-700" />
              Quantity
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {don.quantity} {don.quantity_unit}
            </dd>
          </div>
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <CalendarClock className="h-4 w-4 text-amber-700" />
              Collection Deadline
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {new Date(don.collection_deadline).toLocaleString()}
            </dd>
          </div>
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <MapPin className="h-4 w-4 text-amber-700" />
              Pickup Address
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {don.pickup_address}
            </dd>
          </div>
        </dl>
      </div>

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <h2 className="text-base font-bold text-stone-900">
          Associated NGO Requests ({detail.requests.length})
        </h2>
        {detail.requests.length === 0 ? (
          <p className="mt-3 text-sm text-stone-600">
            No NGO requests recorded for this donation.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {detail.requests.map((r) => (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 text-xs"
              >
                <div>
                  <p className="font-semibold text-stone-900">
                    {r.ngo_organization || r.ngo_name}
                  </p>
                  {r.request_message && (
                    <p className="mt-0.5 text-stone-600">{r.request_message}</p>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <RequestStatusBadge status={r.status} />
                  <Link
                    to={`/admin/requests/${r.id}`}
                    className="font-semibold text-amber-700 hover:underline"
                  >
                    Inspect
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <AuditLogList logs={detail.audit_logs} />
    </div>
  )
}

export default AdminDonationDetail
