import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  Package,
  Send,
} from 'lucide-react'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import FoodSafetyBanner from '../../components/FoodSafetyBanner'
import RequestStatusBadge from '../../components/RequestStatusBadge'
import { getAvailableDonationById } from '../../services/donationService'
import {
  getNgoRequests,
  submitDonationRequest,
} from '../../services/requestService'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  })
}

function NgoDonationDetail() {
  const { donationId } = useParams()
  const [donation, setDonation] = useState(null)
  const [existingRequest, setExistingRequest] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [imageFailed, setImageFailed] = useState(false)

  const [requestMessage, setRequestMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const [submitSuccess, setSubmitSuccess] = useState(null)
  const [isExpired, setIsExpired] = useState(false)

  useEffect(() => {
    let active = true
    Promise.all([
      getAvailableDonationById(donationId),
      getNgoRequests().catch(() => []),
    ])
      .then(([donationData, ngoRequests]) => {
        if (!active) return
        setDonation(donationData)
        setIsExpired(new Date(donationData.collection_deadline) <= new Date())
        const matched = ngoRequests.find(
          (req) => req.donation_id === donationData.id,
        )
        setExistingRequest(matched || null)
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

  const handleRequestSubmit = async (event) => {
    event.preventDefault()
    if (isSubmitting || existingRequest || isExpired) return

    setSubmitError(null)
    setSubmitSuccess(null)
    setIsSubmitting(true)
    try {
      const created = await submitDonationRequest({
        donationId: donation.id,
        requestMessage,
      })
      setExistingRequest(created)
      setRequestMessage('')
      setSubmitSuccess(
        'Your donation request has been submitted and is pending donor approval.',
      )
    } catch (err) {
      setSubmitError(err.message || 'Unable to submit donation request.')
    } finally {
      setIsSubmitting(false)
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

  if (error || !donation) {
    return (
      <div className="space-y-4">
        <Link
          to="/ngo/browse"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Donations
        </Link>
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
          <span>{error || 'Available donation not found.'}</span>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/ngo/browse"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Browse Donations
        </Link>
        <Link
          to="/ngo/requests"
          className="text-sm font-semibold text-amber-700 hover:text-amber-800"
        >
          View My Requests
        </Link>
      </div>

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
          <DonationStatusBadge status={donation.status} />
        </div>

        {donation.image_url && !imageFailed && (
          <div className="mt-6 overflow-hidden rounded-xl border border-stone-200 bg-[#FAF8F5]">
            <img
              src={donation.image_url}
              alt={donation.food_name}
              onError={() => setImageFailed(true)}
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
      </div>

      <FoodSafetyBanner variant="recipient" />

      <section className="rounded-2xl border border-amber-200/70 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <h2 className="text-lg font-bold text-stone-900">Request Donation</h2>
        <p className="mt-1 text-sm text-stone-600">
          Submit a pickup request to the donor for this surplus food batch.
        </p>

        {isExpired && !existingRequest && (
          <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>
              This donation&apos;s collection deadline has passed, so new requests
              are disabled.
            </span>
          </div>
        )}

        {submitSuccess && (
          <div
            role="status"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
            <span>{submitSuccess}</span>
          </div>
        )}

        {submitError && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{submitError}</span>
          </div>
        )}

        {existingRequest ? (
          <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-stone-900">
                Request Submitted
              </span>
              <RequestStatusBadge status={existingRequest.status} />
            </div>
            {existingRequest.request_message && (
              <p className="mt-2 text-sm text-stone-700">
                Message: &ldquo;{existingRequest.request_message}&rdquo;
              </p>
            )}
            <div className="mt-3">
              <Link
                to="/ngo/requests"
                className="text-xs font-semibold text-amber-800 underline hover:text-amber-900"
              >
                Track in My Requests
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRequestSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="ngo-request-message"
                className="mb-1.5 block text-sm font-medium text-stone-700"
              >
                Request message (optional)
              </label>
              <textarea
                id="ngo-request-message"
                rows={3}
                maxLength={500}
                value={requestMessage}
                onChange={(e) => setRequestMessage(e.target.value)}
                placeholder="Share pickup timing availability, number of beneficiaries, or handling notes..."
                className="w-full rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={isSubmitting || isExpired}
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
              {isSubmitting ? 'Submitting Request...' : 'Request Donation'}
            </button>
          </form>
        )}
      </section>
    </div>
  )
}

export default NgoDonationDetail
