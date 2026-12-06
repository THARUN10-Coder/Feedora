import { useCallback, useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  CalendarClock,
  Check,
  CheckCircle2,
  Clock,
  Inbox,
  Loader2,
  Lock,
  MapPin,
  Package,
  Pencil,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import FoodSafetyBanner from '../../components/FoodSafetyBanner'
import RequestStatusBadge from '../../components/RequestStatusBadge'
import SmartNgoRecommendations from '../../components/SmartNgoRecommendations'
import { cancelDonation, getDonationById } from '../../services/donationService'
import {
  approveDonationRequest,
  getDonationRequests,
  rejectDonationRequest,
} from '../../services/requestService'
import { isDonationEditable } from '../../utils/donationHelpers'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function DonationDetail() {
  const { donationId } = useParams()
  const location = useLocation()

  const [donation, setDonation] = useState(null)
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadingRequests, setLoadingRequests] = useState(true)
  const [error, setError] = useState(null)
  const [requestsError, setRequestsError] = useState(null)
  const [flashSuccess, setFlashSuccess] = useState(
    location.state?.flashSuccess || null,
  )
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [isCancelling, setIsCancelling] = useState(false)
  const [processingRequestId, setProcessingRequestId] = useState(null)
  const [isExpired, setIsExpired] = useState(false)

  const refreshRequests = useCallback(async () => {
    setLoadingRequests(true)
    setRequestsError(null)
    try {
      const reqList = await getDonationRequests(donationId)
      setRequests(reqList)
    } catch (err) {
      setRequestsError(err.message || 'Unable to load NGO requests.')
    } finally {
      setLoadingRequests(false)
    }
  }, [donationId])

  useEffect(() => {
    let active = true
    getDonationById(donationId)
      .then((data) => {
        if (!active) return
        setDonation(data)
        setIsExpired(new Date(data.collection_deadline) <= new Date())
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

    getDonationRequests(donationId)
      .then((reqList) => {
        if (!active) return
        setRequests(reqList)
        setRequestsError(null)
      })
      .catch((err) => {
        if (!active) return
        setRequestsError(err.message || 'Unable to load NGO requests.')
      })
      .finally(() => {
        if (!active) return
        setLoadingRequests(false)
      })

    return () => {
      active = false
    }
  }, [donationId])

  const handleCancel = async () => {
    setIsCancelling(true)
    setError(null)
    setFlashSuccess(null)
    try {
      const updated = await cancelDonation(donationId)
      setDonation(updated)
      setConfirmCancel(false)
      setFlashSuccess('Donation has been cancelled.')
      await refreshRequests()
    } catch (err) {
      setError(err.message || 'Unable to cancel donation.')
    } finally {
      setIsCancelling(false)
    }
  }

  const handleApproveRequest = async (requestId) => {
    if (processingRequestId) return
    setProcessingRequestId(requestId)
    setRequestsError(null)
    setFlashSuccess(null)
    try {
      const updatedReq = await approveDonationRequest(requestId)
      setDonation((prev) =>
        prev ? { ...prev, status: updatedReq.donation_status } : prev,
      )
      setFlashSuccess(
        `Approved request from ${updatedReq.ngo_organization || updatedReq.ngo_name}.`,
      )
      await refreshRequests()
    } catch (err) {
      setRequestsError(err.message || 'Unable to approve request.')
    } finally {
      setProcessingRequestId(null)
    }
  }

  const handleRejectRequest = async (requestId) => {
    if (processingRequestId) return
    setProcessingRequestId(requestId)
    setRequestsError(null)
    setFlashSuccess(null)
    try {
      const updatedReq = await rejectDonationRequest(requestId)
      setDonation((prev) =>
        prev ? { ...prev, status: updatedReq.donation_status } : prev,
      )
      setFlashSuccess(
        `Rejected request from ${updatedReq.ngo_organization || updatedReq.ngo_name}.`,
      )
      await refreshRequests()
    } catch (err) {
      setRequestsError(err.message || 'Unable to reject request.')
    } finally {
      setProcessingRequestId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading donation details...</span>
      </div>
    )
  }

  if (error && !donation) {
    return (
      <div className="space-y-4">
        <Link
          to="/donor/donations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Donations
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

  if (!donation) return null

  const editable = isDonationEditable(donation.status)
  const canModify = editable && !isExpired

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/donor/donations"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to My Donations
        </Link>

        {canModify && (
          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to={`/donor/donations/${donation.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
            >
              <Pencil className="h-4 w-4" />
              Edit Donation
            </Link>

            {confirmCancel ? (
              <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5">
                <span className="text-xs font-medium text-rose-800">
                  Cancel listing?
                </span>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleCancel}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-60"
                >
                  {isCancelling && <Loader2 className="h-3 w-3 animate-spin" />}
                  Confirm Cancel
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setConfirmCancel(false)}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700 hover:bg-stone-50"
                >
                  Keep
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmCancel(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-sm font-semibold text-rose-700 transition hover:bg-rose-50"
              >
                <XCircle className="h-4 w-4" />
                Cancel Donation
              </button>
            )}
          </div>
        )}
      </div>

      {flashSuccess && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{flashSuccess}</span>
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

      {!editable && (
        <div className="flex items-center gap-2.5 rounded-xl border border-amber-200/70 bg-amber-50 p-4 text-sm text-amber-900">
          <Lock className="h-4 w-4 shrink-0 text-amber-700" />
          <span>
            This donation is marked as{' '}
            <strong className="capitalize">{donation.status}</strong> and can no
            longer be edited or cancelled.
          </span>
        </div>
      )}

      {editable && isExpired && (
        <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-rose-700" />
          <span>
            The collection deadline for this donation has passed. Editing,
            cancellation, NGO requests, and request approvals are closed.
          </span>
        </div>
      )}

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-stone-100 pb-5">
          <div>
            <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
              {donation.food_category}
            </span>
            <h1 className="mt-2 text-2xl font-bold tracking-tight text-stone-900">
              {donation.food_name}
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {donation.safety_confirmed && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                Safety Confirmed
              </span>
            )}
            {isExpired && (
              <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-800">
                Deadline Passed
              </span>
            )}
            <DonationStatusBadge status={donation.status} />
          </div>
        </div>

        {donation.image_url && (
          <div className="mt-6 overflow-hidden rounded-xl border border-stone-200 bg-[#FAF8F5]">
            <img
              src={donation.image_url}
              alt={donation.food_name}
              className="max-h-72 w-full object-cover"
            />
          </div>
        )}

        <div className="mt-6">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-stone-500">
            Description
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-stone-700">
            {donation.description}
          </p>
        </div>

        <dl className="mt-6 grid gap-4 border-t border-stone-100 pt-6 sm:grid-cols-2">
          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Package className="h-4 w-4 text-amber-700" />
              Quantity
            </dt>
            <dd className="mt-1 text-base font-semibold text-stone-900">
              {donation.quantity} {donation.quantity_unit}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <CalendarClock className="h-4 w-4 text-amber-700" />
              Collection Deadline
            </dt>
            <dd className="mt-1 text-base font-semibold text-stone-900">
              {formatDateTime(donation.collection_deadline)}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Clock className="h-4 w-4 text-amber-700" />
              Preparation Time
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {formatDateTime(donation.preparation_time)}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <Clock className="h-4 w-4 text-amber-700" />
              Packing Time
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {formatDateTime(donation.packing_time)}
            </dd>
          </div>

          <div className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 sm:col-span-2">
            <dt className="flex items-center gap-2 text-xs font-medium text-stone-500">
              <MapPin className="h-4 w-4 text-amber-700" />
              Pickup Address
            </dt>
            <dd className="mt-1 text-sm font-semibold text-stone-900">
              {donation.pickup_address}
            </dd>
            {donation.location && (
              <dd className="mt-1 text-xs text-stone-600">
                Coordinates: {donation.location.latitude},{' '}
                {donation.location.longitude}
              </dd>
            )}
          </div>
        </dl>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4 text-xs text-stone-500">
          <span>Created: {formatDateTime(donation.created_at)}</span>
          <span>Last updated: {formatDateTime(donation.updated_at)}</span>
        </div>
      </div>

      <FoodSafetyBanner variant="donor" />

      <SmartNgoRecommendations donation={donation} isExpired={isExpired} />

      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Inbox className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-lg font-bold text-stone-900">
                NGO Requests Received
              </h2>
              <p className="text-xs text-stone-600">
                Approve one NGO request or reject requests you cannot fulfill.
              </p>
            </div>
          </div>

          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
            {requests.length} {requests.length === 1 ? 'request' : 'requests'}
          </span>
        </div>

        {requestsError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{requestsError}</span>
          </div>
        )}

        {loadingRequests ? (
          <div className="mt-6 flex items-center justify-center p-6 text-sm text-stone-600">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-amber-700" />
            <span>Loading requests...</span>
          </div>
        ) : requests.length === 0 ? (
          <p className="mt-6 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-5 text-center text-sm text-stone-600">
            No NGO requests have been submitted for this donation yet.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {requests.map((req) => {
              const canAct =
                req.status === 'pending' && editable && !isExpired
              const isBusy = processingRequestId === req.id

              return (
                <div
                  key={req.id}
                  className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                        <Building2 className="h-4 w-4" />
                      </span>
                      <div>
                        <p className="text-sm font-bold text-stone-900">
                          {req.ngo_organization || req.ngo_name}
                        </p>
                        {req.ngo_organization && (
                          <p className="text-xs text-stone-600">
                            Contact: {req.ngo_name}
                          </p>
                        )}
                        <p className="mt-0.5 text-xs text-stone-500">
                          Requested {formatDateTime(req.requested_at)}
                        </p>
                      </div>
                    </div>

                    <RequestStatusBadge status={req.status} />
                  </div>

                  {req.request_message && (
                    <p className="mt-3 rounded-lg border border-stone-200/80 bg-white p-3 text-sm text-stone-700">
                      {req.request_message}
                    </p>
                  )}

                  {canAct && (
                    <div className="mt-4 flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={Boolean(processingRequestId)}
                        onClick={() => handleApproveRequest(req.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <Check className="h-3.5 w-3.5" />
                        )}
                        Approve Request
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(processingRequestId)}
                        onClick={() => handleRejectRequest(req.id)}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        <X className="h-3.5 w-3.5" />
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              )
            })}
          </div>
        )}
      </section>
    </div>
  )
}

export default DonationDetail
