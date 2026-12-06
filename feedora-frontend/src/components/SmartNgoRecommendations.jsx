import { useState } from 'react'
import {
  AlertCircle,
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Info,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  ServerOff,
  Sparkles,
} from 'lucide-react'
import { getDonationRecommendations } from '../services/donationService'

function SmartNgoRecommendations({ donation, isExpired }) {
  const hasSavedCoordinates =
    donation?.location?.latitude !== undefined &&
    donation?.location?.longitude !== undefined

  const [dietType, setDietType] = useState('veg')
  const [pickupRequired, setPickupRequired] = useState('1')
  const [topN, setTopN] = useState('5')
  const [latitude, setLatitude] = useState(
    hasSavedCoordinates ? String(donation.location.latitude) : '',
  )
  const [longitude, setLongitude] = useState(
    hasSavedCoordinates ? String(donation.location.longitude) : '',
  )

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [serviceUnavailable, setServiceUnavailable] = useState(false)
  const [result, setResult] = useState(null)

  const isCancelled = donation?.status === 'cancelled'
  const isIneligible = isCancelled || isExpired

  const handleRequestRecommendations = async (event) => {
    event?.preventDefault()
    if (loading || isIneligible) return

    const hasLatInput = latitude.trim() !== ''
    const hasLngInput = longitude.trim() !== ''
    if (!hasSavedCoordinates && (!hasLatInput || !hasLngInput)) {
      setServiceUnavailable(false)
      setError(
        'Enter pickup latitude and longitude coordinates to match nearby NGOs.',
      )
      return
    }
    if (hasLatInput !== hasLngInput) {
      setServiceUnavailable(false)
      setError('Provide both latitude and longitude, or leave both blank.')
      return
    }

    const payload = {
      diet_type: dietType,
      pickup_required: Number(pickupRequired),
      top_n: Number(topN),
    }

    if (hasLatInput && hasLngInput) {
      const latNum = Number(latitude)
      const lngNum = Number(longitude)
      if (Number.isNaN(latNum) || latNum < -90 || latNum > 90) {
        setServiceUnavailable(false)
        setError('Latitude must be between -90 and 90.')
        return
      }
      if (Number.isNaN(lngNum) || lngNum < -180 || lngNum > 180) {
        setServiceUnavailable(false)
        setError('Longitude must be between -180 and 180.')
        return
      }
      payload.latitude = latNum
      payload.longitude = lngNum
    }

    setLoading(true)
    setError(null)
    setServiceUnavailable(false)
    try {
      const data = await getDonationRecommendations(donation.id, payload)
      setResult(data)
    } catch (err) {
      const unavailableStatus =
        err?.status === 502 || err?.status === 503 || err?.status === 504
      setServiceUnavailable(Boolean(unavailableStatus))
      setError(
        err?.message || 'Unable to generate Smart NGO recommendations right now.',
      )
    } finally {
      setLoading(false)
    }
  }

  return (
    <section
      aria-labelledby="smart-ngo-rec-heading"
      className="rounded-2xl border border-amber-200/70 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8"
    >
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-4">
        <div className="flex items-start gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <h2
              id="smart-ngo-rec-heading"
              className="text-lg font-bold text-stone-900"
            >
              Smart NGO Recommendations
            </h2>
            <p className="text-xs text-stone-600">
              Advisory matching based on food category, quantity, distance, and
              remaining collection window.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRequestRecommendations}
          disabled={loading || isIneligible}
          className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : result ? (
            <RefreshCw className="h-3.5 w-3.5" />
          ) : (
            <Sparkles className="h-3.5 w-3.5" />
          )}
          {loading
            ? 'Analyzing Matches...'
            : result
              ? 'Refresh Recommendations'
              : 'Get Smart Recommendations'}
        </button>
      </div>

      {isIneligible ? (
        <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 text-sm text-stone-700">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
          <span>
            {isCancelled
              ? 'Smart NGO recommendations are unavailable because this donation is cancelled.'
              : 'Smart NGO recommendations are closed because this donation has passed its collection deadline.'}
          </span>
        </div>
      ) : (
        <form
          onSubmit={handleRequestRecommendations}
          className="mt-4 grid gap-3 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 sm:grid-cols-3"
        >
          <div>
            <label
              htmlFor="rec-diet-type"
              className="mb-1 block text-xs font-medium text-stone-600"
            >
              Diet Preference
            </label>
            <select
              id="rec-diet-type"
              value={dietType}
              onChange={(e) => setDietType(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="veg">Vegetarian (veg)</option>
              <option value="nonveg">Non-Vegetarian (nonveg)</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="rec-pickup-required"
              className="mb-1 block text-xs font-medium text-stone-600"
            >
              Pickup Requirement
            </label>
            <select
              id="rec-pickup-required"
              value={pickupRequired}
              onChange={(e) => setPickupRequired(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="1">NGO pickup required</option>
              <option value="0">Donor drop-off / no pickup</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="rec-top-n"
              className="mb-1 block text-xs font-medium text-stone-600"
            >
              Max Results
            </label>
            <select
              id="rec-top-n"
              value={topN}
              onChange={(e) => setTopN(e.target.value)}
              className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs font-medium text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="3">Top 3 NGOs</option>
              <option value="5">Top 5 NGOs</option>
              <option value="10">Top 10 NGOs</option>
            </select>
          </div>

          {!hasSavedCoordinates && (
            <>
              <div>
                <label
                  htmlFor="rec-latitude"
                  className="mb-1 block text-xs font-medium text-stone-600"
                >
                  Pickup Latitude *
                </label>
                <input
                  id="rec-latitude"
                  type="number"
                  step="any"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="e.g. 13.0827"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-amber-700 focus:outline-none"
                />
              </div>
              <div>
                <label
                  htmlFor="rec-longitude"
                  className="mb-1 block text-xs font-medium text-stone-600"
                >
                  Pickup Longitude *
                </label>
                <input
                  id="rec-longitude"
                  type="number"
                  step="any"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="e.g. 80.2707"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-stone-900 placeholder-stone-400 focus:border-amber-700 focus:outline-none"
                />
              </div>
              <div className="flex items-end">
                <p className="text-[11px] leading-snug text-stone-500">
                  Saved pickup coordinates are missing on this donation; enter
                  coordinates to run distance matching.
                </p>
              </div>
            </>
          )}
        </form>
      )}

      {serviceUnavailable && error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <div className="flex items-start gap-2.5">
            <ServerOff className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
            <div>
              <p className="font-semibold text-stone-900">
                Recommendation Service Temporarily Unavailable
              </p>
              <p className="mt-0.5 text-xs text-stone-700">{error}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleRequestRecommendations}
            disabled={loading || isIneligible}
            className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
          >
            Retry
          </button>
        </div>
      )}

      {!serviceUnavailable && error && (
        <div
          role="alert"
          className="mt-4 flex flex-wrap items-start justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={handleRequestRecommendations}
            disabled={loading || isIneligible}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading && (
        <div className="mt-5 flex items-center justify-center rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-8 text-sm font-medium text-stone-600">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
          <span>Scoring eligible NGOs via the Smart NGO model...</span>
        </div>
      )}

      {!loading && !error && !result && !isIneligible && (
        <p className="mt-4 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-5 text-center text-sm text-stone-600">
          Select preferences above and click{' '}
          <strong className="font-semibold text-stone-900">
            Get Smart Recommendations
          </strong>{' '}
          to view ranked partner NGOs for this donation.
        </p>
      )}

      {!loading && result && result.recommendations.length === 0 && (
        <div className="mt-4 rounded-xl border border-stone-200 bg-[#FAF8F5] p-5 text-center text-sm text-stone-600">
          No eligible NGOs matched all category ({result.ml_category_used}), diet (
          {result.diet_type_used}), distance, capacity, and collection-window
          constraints for this donation.
        </div>
      )}

      {!loading && result && result.recommendations.length > 0 && (
        <div className="mt-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
            <span>
              Showing{' '}
              <strong className="text-stone-900">
                {result.total_recommendations}
              </strong>{' '}
              recommended{' '}
              {result.total_recommendations === 1 ? 'NGO' : 'NGOs'} (matched as{' '}
              <span className="font-medium text-stone-800">
                {result.ml_category_used}
              </span>{' '}
              • {result.safe_hours_remaining}h window)
            </span>
          </div>

          <div className="space-y-3">
            {result.recommendations.map((rec, index) => (
              <div
                key={rec.ngo_id}
                className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 transition hover:border-amber-300"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-800">
                      #{index + 1}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <Building2 className="h-4 w-4 text-amber-700" />
                        <p className="text-sm font-bold text-stone-900">
                          {rec.ngo_name}
                        </p>
                        <span className="rounded-md bg-stone-200/70 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                          {rec.ngo_id}
                        </span>
                      </div>

                      <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-600">
                        {rec.distance_km !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-amber-700" />
                            {rec.distance_km} km away
                          </span>
                        )}
                        {rec.available_capacity_kg !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Package className="h-3.5 w-3.5 text-amber-700" />
                            Capacity: {Math.round(rec.available_capacity_kg)} kg
                          </span>
                        )}
                        {rec.pickup_eta_hours !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Clock className="h-3.5 w-3.5 text-amber-700" />
                            Est. ETA: {rec.pickup_eta_hours.toFixed(1)} hrs
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                      <Award className="h-3.5 w-3.5 text-amber-700" />
                      Score: {rec.recommendation_score}
                    </span>
                  </div>
                </div>

                {Array.isArray(rec.reasons) && rec.reasons.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {rec.reasons.map((reason) => (
                      <span
                        key={reason}
                        className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-stone-700"
                      >
                        <CheckCircle2 className="h-3 w-3 text-amber-700" />
                        {reason}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

          {result.advisory_note && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200/80 bg-amber-50/70 p-3 text-xs leading-relaxed text-stone-700">
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
              <span>{result.advisory_note}</span>
            </div>
          )}
        </div>
      )}
    </section>
  )
}

export default SmartNgoRecommendations
