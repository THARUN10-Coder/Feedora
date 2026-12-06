import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CalendarClock,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  MapPin,
  Package,
  Pencil,
  PlusCircle,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import DonationForm from '../../components/DonationForm'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import FoodSafetyBanner from '../../components/FoodSafetyBanner'
import { isDonationEditable } from '../../utils/donationHelpers'
import EmptySectionState from '../../components/EmptySectionState'
import {
  cancelDonation,
  createDonation,
  getMyDonations,
} from '../../services/donationService'

const STATUS_FILTERS = [
  'all',
  'available',
  'requested',
  'approved',
  'collected',
  'delivered',
  'cancelled',
]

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

export function DonorDonations() {
  const [donations, setDonations] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')
  const [confirmCancelId, setConfirmCancelId] = useState(null)
  const [cancellingId, setCancellingId] = useState(null)
  const [actionNotice, setActionNotice] = useState(null)
  const [snapshotTimeMs, setSnapshotTimeMs] = useState(() => Date.now())

  const loadDonations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const items = await getMyDonations()
      setDonations(items)
      setSnapshotTimeMs(Date.now())
    } catch (err) {
      setError(err.message || 'Unable to load your donations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getMyDonations()
      .then((items) => {
        if (!active) return
        setDonations(items)
        setSnapshotTimeMs(Date.now())
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load your donations.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [])

  const handleCancelDonation = async (donationId) => {
    setCancellingId(donationId)
    setActionNotice(null)
    setError(null)
    try {
      const updated = await cancelDonation(donationId)
      setDonations((prev) =>
        prev.map((item) => (item.id === donationId ? updated : item)),
      )
      setConfirmCancelId(null)
      setActionNotice(`Donation "${updated.food_name}" has been cancelled.`)
    } catch (err) {
      setError(err.message || 'Unable to cancel donation.')
    } finally {
      setCancellingId(null)
    }
  }

  const filteredDonations =
    statusFilter === 'all'
      ? donations
      : donations.filter((item) => item.status === statusFilter)

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading your donations...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            My Donations
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Track, edit, or cancel your surplus food listings before approval.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadDonations}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link
            to="/donor/create"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
          >
            <PlusCircle className="h-4 w-4" />
            Create Donation
          </Link>
        </div>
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
            onClick={loadDonations}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {donations.length === 0 && !error ? (
        <EmptySectionState
          icon={Package}
          title="No donations listed yet"
          description="Create your first surplus food donation to make it discoverable for partner NGOs."
          badge="Empty State"
          action={
            <Link
              to="/donor/create"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              <PlusCircle className="h-4 w-4" />
              Create Donation
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {STATUS_FILTERS.map((statusKey) => {
              const count =
                statusKey === 'all'
                  ? donations.length
                  : donations.filter((d) => d.status === statusKey).length
              const active = statusFilter === statusKey
              return (
                <button
                  key={statusKey}
                  type="button"
                  onClick={() => setStatusFilter(statusKey)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold capitalize transition ${
                    active
                      ? 'border-amber-700 bg-amber-700 text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:border-amber-200 hover:bg-amber-50 hover:text-stone-900'
                  }`}
                >
                  <span>{statusKey}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.2 text-[11px] ${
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

          {filteredDonations.length === 0 ? (
            <EmptySectionState
              icon={Package}
              title={`No ${statusFilter} donations`}
              description="Try selecting another status filter or create a new donation listing."
              badge="Filtered Empty State"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredDonations.map((donation) => {
                const editable = isDonationEditable(donation.status)
                const deadlineMs = new Date(donation.collection_deadline).getTime()
                const isExpired =
                  !Number.isNaN(deadlineMs) && deadlineMs <= snapshotTimeMs
                const canModify = editable && !isExpired
                const isConfirming = confirmCancelId === donation.id
                const isCancelling = cancellingId === donation.id

                return (
                  <article
                    key={donation.id}
                    className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)] transition hover:border-amber-200"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-block rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                              {donation.food_category}
                            </span>
                            {donation.safety_confirmed && (
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                                <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                Safety Confirmed
                              </span>
                            )}
                          </div>
                          <h3 className="mt-1.5 truncate text-base font-bold text-stone-900">
                            {donation.food_name}
                          </h3>
                        </div>
                        <DonationStatusBadge status={donation.status} />
                      </div>

                      <p className="mt-2 line-clamp-2 text-sm text-stone-600">
                        {donation.description}
                      </p>

                      <dl className="mt-4 space-y-2 border-t border-stone-100 pt-3 text-xs text-stone-600">
                        <div className="flex items-center gap-2">
                          <Package className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <dt className="sr-only">Quantity</dt>
                          <dd className="font-semibold text-stone-900">
                            {donation.quantity} {donation.quantity_unit}
                          </dd>
                        </div>
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <dt className="sr-only">Prepared and packed</dt>
                          <dd>
                            Prepared: {formatDateTime(donation.preparation_time)} • Packed:{' '}
                            {formatDateTime(donation.packing_time)}
                          </dd>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <CalendarClock className="h-3.5 w-3.5 shrink-0 text-amber-700" />
                            <dt className="sr-only">Collection deadline</dt>
                            <dd>
                              Deadline: {formatDateTime(donation.collection_deadline)}
                            </dd>
                          </div>
                          {isExpired && editable && (
                            <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                              Expired
                            </span>
                          )}
                        </div>
                        <div className="flex items-start gap-2">
                          <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-700" />
                          <dt className="sr-only">Pickup address</dt>
                          <dd className="line-clamp-1">{donation.pickup_address}</dd>
                        </div>
                      </dl>
                    </div>

                    <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
                      <Link
                        to={`/donor/donations/${donation.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:border-amber-200 hover:bg-amber-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        View Details
                      </Link>

                      {canModify ? (
                        <div className="flex items-center gap-2">
                          <Link
                            to={`/donor/donations/${donation.id}/edit`}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                            Edit
                          </Link>

                          {isConfirming ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => handleCancelDonation(donation.id)}
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                              >
                                {isCancelling && (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                )}
                                Confirm
                              </button>
                              <button
                                type="button"
                                disabled={isCancelling}
                                onClick={() => setConfirmCancelId(null)}
                                className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmCancelId(donation.id)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                            >
                              <XCircle className="h-3.5 w-3.5" />
                              Cancel
                            </button>
                          )}
                        </div>
                      ) : editable && isExpired ? (
                        <span className="text-xs font-medium text-rose-700">
                          Deadline passed — actions locked
                        </span>
                      ) : null}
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

export function CreateDonation() {
  const navigate = useNavigate()
  const [submitError, setSubmitError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const handleCreate = async (payload) => {
    setSubmitError(null)
    setSuccessMessage(null)
    setIsSubmitting(true)
    try {
      const created = await createDonation(payload)
      setSuccessMessage(`Donation "${created.food_name}" created successfully.`)
      navigate(`/donor/donations/${created.id}`, {
        replace: true,
        state: {
          flashSuccess: `Donation "${created.food_name}" is now listed as available.`,
        },
      })
    } catch (err) {
      setSubmitError(err.message || 'Failed to create donation.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Create Surplus Food Donation
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Provide food, timing, and pickup details for partner NGOs.
          </p>
        </div>

        <Link
          to="/donor/donations"
          className="rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50"
        >
          View My Donations
        </Link>
      </div>

      {successMessage && (
        <div
          role="status"
          className="flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <FoodSafetyBanner variant="donor" compact />

      <DonationForm
        mode="create"
        onSubmit={handleCreate}
        submitError={submitError}
        isSubmitting={isSubmitting}
        cancelAction={
          <Link
            to="/donor/donations"
            className="rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-amber-50"
          >
            Cancel
          </Link>
        }
      />
    </div>
  )
}
