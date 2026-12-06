import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CalendarClock,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Eye,
  Filter,
  Loader2,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
} from 'lucide-react'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import EmptySectionState from '../../components/EmptySectionState'
import FoodSafetyBanner from '../../components/FoodSafetyBanner'
import RequestStatusBadge from '../../components/RequestStatusBadge'
import { browseAvailableDonations } from '../../services/donationService'
import { getNgoRequests } from '../../services/requestService'
import { FOOD_CATEGORIES, QUANTITY_UNITS } from '../../utils/donationHelpers'

const PAGE_SIZE = 9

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

function getUrgencyLabel(deadlineIso, nowMs) {
  const diffMs = new Date(deadlineIso).getTime() - nowMs
  if (Number.isNaN(diffMs) || diffMs <= 0) return null
  const totalMinutes = Math.floor(diffMs / 60000)
  if (totalMinutes < 60) return `${totalMinutes}m left`
  const hours = Math.floor(totalMinutes / 60)
  if (hours < 24) return `${hours}h left`
  const days = Math.floor(hours / 24)
  return `${days}d left`
}

function DonationImage({ src, alt }) {
  const [failed, setFailed] = useState(false)
  if (!src || failed) return null

  return (
    <div className="mb-4 overflow-hidden rounded-xl border border-stone-200/80 bg-[#FAF8F5]">
      <img
        src={src}
        alt={alt}
        onError={() => setFailed(true)}
        className="h-40 w-full object-cover"
      />
    </div>
  )
}

export function BrowseDonations() {
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState({
    search: '',
    category: '',
    quantity_unit: '',
    min_quantity: '',
    page: 1,
  })
  const [result, setResult] = useState({
    items: [],
    total: 0,
    page: 1,
    page_size: PAGE_SIZE,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [snapshotTimeMs, setSnapshotTimeMs] = useState(() => Date.now())

  const fetchDonations = useCallback(async (activeFilters) => {
    setLoading(true)
    setError(null)
    try {
      const data = await browseAvailableDonations({
        ...activeFilters,
        page_size: PAGE_SIZE,
      })
      setResult(data)
      setSnapshotTimeMs(Date.now())
    } catch (err) {
      setError(err.message || 'Unable to load available donations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    browseAvailableDonations({ ...filters, page_size: PAGE_SIZE })
      .then((data) => {
        if (!active) return
        setResult(data)
        setSnapshotTimeMs(Date.now())
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load available donations.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })

    return () => {
      active = false
    }
  }, [filters])

  const hasActiveFilters = Boolean(
    filters.search || filters.category || filters.quantity_unit || filters.min_quantity,
  )

  const handleSearchSubmit = (event) => {
    event.preventDefault()
    setLoading(true)
    setFilters((prev) => ({
      ...prev,
      search: searchInput.trim(),
      page: 1,
    }))
  }

  const handleFilterChange = (field) => (event) => {
    const value = event.target.value
    setLoading(true)
    setFilters((prev) => ({
      ...prev,
      [field]: value,
      page: 1,
    }))
  }

  const handleResetFilters = () => {
    setSearchInput('')
    setLoading(true)
    setFilters({
      search: '',
      category: '',
      quantity_unit: '',
      min_quantity: '',
      page: 1,
    })
  }

  const handlePageChange = (nextPage) => {
    setLoading(true)
    setFilters((prev) => ({ ...prev, page: nextPage }))
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Browse Available Donations
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Sorted by earliest collection deadline so urgent surplus food appears first.
          </p>
        </div>

        <button
          type="button"
          onClick={() => fetchDonations(filters)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50 disabled:opacity-60 sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      <FoodSafetyBanner variant="recipient" compact />

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-5">
        <form onSubmit={handleSearchSubmit} className="grid gap-3 md:grid-cols-12">
          <div className="md:col-span-5">
            <label htmlFor="ngo-search-input" className="sr-only">
              Search by food name or category
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="ngo-search-input"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by food name or category..."
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="ngo-category-filter" className="sr-only">
              Filter by category
            </label>
            <div className="relative">
              <Filter className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <select
                id="ngo-category-filter"
                value={filters.category}
                onChange={handleFilterChange('category')}
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              >
                <option value="">All Categories</option>
                {FOOD_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="ngo-unit-filter" className="sr-only">
              Filter by unit
            </label>
            <select
              id="ngo-unit-filter"
              value={filters.quantity_unit}
              onChange={handleFilterChange('quantity_unit')}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            >
              <option value="">All Units</option>
              {QUANTITY_UNITS.map((unit) => (
                <option key={unit} value={unit}>
                  {unit}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Search
            </button>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                aria-label="Reset filters"
                className="inline-flex items-center justify-center rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm font-medium text-stone-700 transition hover:bg-amber-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 text-xs text-stone-600">
          <div className="flex items-center gap-2">
            <label htmlFor="ngo-min-qty" className="font-medium text-stone-600">
              Minimum quantity:
            </label>
            <input
              id="ngo-min-qty"
              type="number"
              min="1"
              step="any"
              value={filters.min_quantity}
              onChange={handleFilterChange('min_quantity')}
              placeholder="Any"
              className="w-24 rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs text-stone-900 focus:border-amber-700 focus:outline-none"
            />
          </div>

          <span>
            {loading
              ? 'Loading available donations...'
              : `${result.total} eligible donation${result.total === 1 ? '' : 's'} found`}
          </span>
        </div>
      </section>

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
            onClick={() => fetchDonations(filters)}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
          <span>Searching available surplus food...</span>
        </div>
      ) : result.items.length === 0 && !error ? (
        hasActiveFilters ? (
          <EmptySectionState
            icon={Search}
            title="No matching donations found"
            description="Try adjusting your search keywords, category, or minimum quantity filters."
            badge="No Matches"
            action={
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
              >
                <RotateCcw className="h-4 w-4" />
                Reset Filters
              </button>
            }
          />
        ) : (
          <EmptySectionState
            icon={Package}
            title="No donations are currently available"
            description="There are no active surplus food listings with upcoming collection deadlines right now. Please check back shortly."
            badge="Empty State"
          />
        )
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {result.items.map((donation) => {
              const urgency = getUrgencyLabel(
                donation.collection_deadline,
                snapshotTimeMs,
              )
              return (
                <article
                  key={donation.id}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)] transition hover:border-amber-200"
                >
                  <div>
                    <DonationImage
                      src={donation.image_url}
                      alt={donation.food_name}
                    />

                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-block rounded-md bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        {donation.food_category}
                      </span>
                      <DonationStatusBadge status={donation.status} />
                    </div>

                    <h3 className="mt-2.5 text-base font-bold text-stone-900">
                      {donation.food_name}
                    </h3>

                    <p className="mt-1.5 line-clamp-2 text-sm text-stone-600">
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
                          <dd>{formatDateTime(donation.collection_deadline)}</dd>
                        </div>
                        {urgency && (
                          <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                            {urgency}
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

                  <div className="mt-5 border-t border-stone-100 pt-4">
                    <Link
                      to={`/ngo/browse/${donation.id}`}
                      className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-amber-800"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>

          {result.total_pages > 1 && (
            <nav
              aria-label="Donations pagination"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-3.5 text-sm shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
            >
              <span className="text-xs font-medium text-stone-600">
                Page {result.page} of {result.total_pages}
              </span>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!result.has_prev}
                  onClick={() => handlePageChange(result.page - 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <ChevronLeft className="h-4 w-4" />
                  Previous
                </button>
                <button
                  type="button"
                  disabled={!result.has_next}
                  onClick={() => handlePageChange(result.page + 1)}
                  className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-amber-50 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Next
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            </nav>
          )}
        </>
      )}
    </div>
  )
}

const REQUEST_FILTERS = ['all', 'pending', 'approved', 'rejected', 'cancelled']

export function NgoRequests() {
  const [requests, setRequests] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [statusFilter, setStatusFilter] = useState('all')

  const loadRequests = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const data = await getNgoRequests()
      setRequests(data)
    } catch (err) {
      setError(err.message || 'Unable to load your submitted requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getNgoRequests()
      .then((data) => {
        if (!active) return
        setRequests(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load your submitted requests.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const filteredRequests =
    statusFilter === 'all'
      ? requests
      : requests.filter((req) => req.status === statusFilter)

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading your donation requests...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            My Donation Requests
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Track donor responses and current status for all submitted requests.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadRequests}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <Link
            to="/ngo/browse"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
          >
            <Search className="h-4 w-4" />
            Browse Donations
          </Link>
        </div>
      </div>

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
            onClick={loadRequests}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {requests.length === 0 && !error ? (
        <EmptySectionState
          icon={ClipboardList}
          title="No donation requests yet"
          description="Browse available surplus food donations and submit a request to coordinate pickup for your community."
          badge="Empty State"
          action={
            <Link
              to="/ngo/browse"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              <Search className="h-4 w-4" />
              Browse Donations
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {REQUEST_FILTERS.map((key) => {
              const count =
                key === 'all'
                  ? requests.length
                  : requests.filter((r) => r.status === key).length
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

          {filteredRequests.length === 0 ? (
            <EmptySectionState
              icon={ClipboardList}
              title={`No ${statusFilter} requests`}
              description="Try selecting a different status filter."
              badge="Filtered Empty State"
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {filteredRequests.map((req) => (
                <article
                  key={req.id}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                          {req.food_category}
                        </span>
                        <h3 className="mt-1.5 text-base font-bold text-stone-900">
                          {req.food_name}
                        </h3>
                      </div>
                      <RequestStatusBadge status={req.status} />
                    </div>

                    {req.request_message && (
                      <p className="mt-2.5 rounded-xl bg-[#FAF8F5] p-3 text-xs leading-relaxed text-stone-700">
                        &ldquo;{req.request_message}&rdquo;
                      </p>
                    )}

                    <dl className="mt-4 space-y-1.5 border-t border-stone-100 pt-3 text-xs text-stone-600">
                      <div className="flex items-center justify-between gap-2">
                        <dt>Quantity:</dt>
                        <dd className="font-semibold text-stone-900">
                          {req.quantity} {req.quantity_unit}
                        </dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Collection deadline:</dt>
                        <dd>{formatDateTime(req.collection_deadline)}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Pickup address:</dt>
                        <dd className="truncate">{req.pickup_address}</dd>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <dt>Donation status:</dt>
                        <dd>
                          <DonationStatusBadge status={req.donation_status} />
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-4 border-t border-stone-100 pt-3 text-[11px] text-stone-500">
                    Requested {formatDateTime(req.requested_at)}
                  </div>
                </article>
              ))}
            </div>
          )}
        </>
      )}
    </div>
  )
}
