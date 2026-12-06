import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  Filter,
  Loader2,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import EmptySectionState from '../../components/EmptySectionState'
import PaginationBar from '../../components/PaginationBar'
import RequestStatusBadge from '../../components/RequestStatusBadge'
import { useAuth } from '../../hooks/useAuth'
import {
  getAdminDonations,
  getAdminRequests,
  getAdminUsers,
  updateAdminUserStatus,
} from '../../services/adminService'
import { FOOD_CATEGORIES } from '../../utils/donationHelpers'

const PAGE_SIZE = 10

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const d = new Date(isoString)
  return Number.isNaN(d.getTime()) ? '—' : d.toLocaleString()
}

export function ManageUsers() {
  const { user: currentAdmin } = useAuth()
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState({
    search: '',
    role: '',
    is_active: '',
    page: 1,
  })
  const [result, setResult] = useState({
    items: [],
    total: 0,
    page: 1,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [confirmUserId, setConfirmUserId] = useState(null)
  const [updatingUserId, setUpdatingUserId] = useState(null)

  const loadUsers = useCallback(async (activeFilters) => {
    setLoading(true)
    setError(null)
    try {
      const data = await getAdminUsers({
        search: activeFilters.search,
        role: activeFilters.role,
        is_active:
          activeFilters.is_active === ''
            ? undefined
            : activeFilters.is_active === 'true',
        page: activeFilters.page,
        page_size: PAGE_SIZE,
      })
      setResult(data)
    } catch (err) {
      setError(err.message || 'Unable to load users.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getAdminUsers({
      search: filters.search,
      role: filters.role,
      is_active:
        filters.is_active === '' ? undefined : filters.is_active === 'true',
      page: filters.page,
      page_size: PAGE_SIZE,
    })
      .then((data) => {
        if (!active) return
        setResult(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load users.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  const handleToggleStatus = async (targetUser, nextActive) => {
    if (updatingUserId) return
    setUpdatingUserId(targetUser.id)
    setError(null)
    setNotice(null)
    try {
      const updated = await updateAdminUserStatus(targetUser.id, {
        isActive: nextActive,
        reason: nextActive
          ? 'Activated from Admin Users console'
          : 'Deactivated from Admin Users console',
      })
      setResult((prev) => ({
        ...prev,
        items: prev.items.map((u) => (u.id === updated.id ? updated : u)),
      }))
      setConfirmUserId(null)
      setNotice(
        `${updated.full_name} has been ${updated.is_active ? 'activated' : 'deactivated'}.`,
      )
    } catch (err) {
      setError(err.message || 'Unable to update user status.')
    } finally {
      setUpdatingUserId(null)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Manage Users
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Search accounts, inspect profiles, and activate or deactivate access.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadUsers(filters)}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50 sm:self-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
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

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setLoading(true)
            setFilters((prev) => ({
              ...prev,
              search: searchInput.trim(),
              page: 1,
            }))
          }}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-5">
            <label htmlFor="admin-user-search" className="sr-only">
              Search users by name or email
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="admin-user-search"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder-stone-400 focus:border-amber-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter by role"
              value={filters.role}
              onChange={(e) => {
                setLoading(true)
                setFilters((p) => ({ ...p, role: e.target.value, page: 1 }))
              }}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="">All Roles</option>
              <option value="donor">Donor</option>
              <option value="ngo">NGO</option>
              <option value="volunteer">Volunteer</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter by status"
              value={filters.is_active}
              onChange={(e) => {
                setLoading(true)
                setFilters((p) => ({ ...p, is_active: e.target.value, page: 1 }))
              }}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="true">Active</option>
              <option value="false">Inactive</option>
            </select>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
            >
              Filter
            </button>
            {(filters.search || filters.role || filters.is_active) && (
              <button
                type="button"
                aria-label="Reset user filters"
                onClick={() => {
                  setSearchInput('')
                  setLoading(true)
                  setFilters({ search: '', role: '', is_active: '', page: 1 })
                }}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-stone-700 hover:bg-amber-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </section>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
          <span>Loading users...</span>
        </div>
      ) : result.items.length === 0 ? (
        <EmptySectionState
          icon={Users}
          title="No matching users found"
          description="Try adjusting your search or role/status filters."
          badge="Empty State"
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {result.items.map((u) => {
              const isSelf = currentAdmin?.id === u.id
              const isConfirming = confirmUserId === u.id
              const isBusy = updatingUserId === u.id

              return (
                <article
                  key={u.id}
                  className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
                >
                  <div>
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-bold text-stone-900">
                          {u.full_name}
                        </h3>
                        <p className="text-xs text-stone-600">{u.email}</p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-amber-900">
                          {u.role}
                        </span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                            u.is_active
                              ? 'bg-emerald-50 text-emerald-800'
                              : 'bg-rose-50 text-rose-700'
                          }`}
                        >
                          {u.is_active ? 'Active' : 'Inactive'}
                        </span>
                      </div>
                    </div>

                    <p className="mt-3 text-xs text-stone-500">
                      Joined {formatDateTime(u.created_at)}
                      {u.organization_name ? ` • ${u.organization_name}` : ''}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4">
                    <Link
                      to={`/admin/users/${u.id}`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-amber-50"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </Link>

                    {isSelf ? (
                      <span className="text-xs font-medium text-stone-500">
                        Current Admin
                      </span>
                    ) : isConfirming ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleToggleStatus(u, !u.is_active)}
                          className="inline-flex items-center gap-1 rounded-xl bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
                        >
                          {isBusy && (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          )}
                          Confirm
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmUserId(null)}
                          className="rounded-xl border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmUserId(u.id)}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold transition ${
                          u.is_active
                            ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                            : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                        }`}
                      >
                        {u.is_active ? (
                          <>
                            <UserX className="h-3.5 w-3.5" />
                            Deactivate
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5" />
                            Activate
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </article>
              )
            })}
          </div>

          <PaginationBar
            page={result.page}
            totalPages={result.total_pages}
            hasPrev={result.has_prev}
            hasNext={result.has_next}
            onPageChange={(nextPage) => {
              setLoading(true)
              setFilters((p) => ({ ...p, page: nextPage }))
            }}
          />
        </>
      )}
    </div>
  )
}

export function ManageDonations() {
  const [searchInput, setSearchInput] = useState('')
  const [filters, setFilters] = useState({
    search: '',
    status: '',
    category: '',
    page: 1,
  })
  const [result, setResult] = useState({
    items: [],
    total: 0,
    page: 1,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadDonations = useCallback(async (activeFilters) => {
    setLoading(true)
    setError(null)
    try {
      const data = await getAdminDonations({
        ...activeFilters,
        page_size: PAGE_SIZE,
      })
      setResult(data)
    } catch (err) {
      setError(err.message || 'Unable to load donations.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getAdminDonations({ ...filters, page_size: PAGE_SIZE })
      .then((data) => {
        if (!active) return
        setResult(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load donations.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Manage Donations
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Inspect all platform surplus listings and intervene where necessary.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDonations(filters)}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50 sm:self-auto"
        >
          <RefreshCw className="h-4 w-4" />
          Refresh
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-5">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            setLoading(true)
            setFilters((p) => ({ ...p, search: searchInput.trim(), page: 1 }))
          }}
          className="grid gap-3 md:grid-cols-12"
        >
          <div className="md:col-span-5">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                aria-label="Search donations"
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by food, category, or address..."
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder-stone-400 focus:border-amber-700 focus:outline-none"
              />
            </div>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter donations by status"
              value={filters.status}
              onChange={(e) => {
                setLoading(true)
                setFilters((p) => ({ ...p, status: e.target.value, page: 1 }))
              }}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="available">Available</option>
              <option value="requested">Requested</option>
              <option value="approved">Approved</option>
              <option value="collected">Collected</option>
              <option value="delivered">Delivered</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Filter donations by category"
              value={filters.category}
              onChange={(e) => {
                setLoading(true)
                setFilters((p) => ({ ...p, category: e.target.value, page: 1 }))
              }}
              className="w-full rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="">All Categories</option>
              {FOOD_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2 md:col-span-2">
            <button
              type="submit"
              className="flex-1 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-amber-800"
            >
              Search
            </button>
            {(filters.search || filters.status || filters.category) && (
              <button
                type="button"
                aria-label="Reset donation filters"
                onClick={() => {
                  setSearchInput('')
                  setLoading(true)
                  setFilters({ search: '', status: '', category: '', page: 1 })
                }}
                className="rounded-xl border border-stone-300 bg-white px-3 py-2.5 text-stone-700 hover:bg-amber-50"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            )}
          </div>
        </form>
      </section>

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
          <span>Loading donations...</span>
        </div>
      ) : result.items.length === 0 ? (
        <EmptySectionState
          icon={Package}
          title="No donations found"
          description="No surplus food listings match your current filters."
          badge="Empty State"
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {result.items.map((don) => (
              <article
                key={don.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
                        {don.food_category}
                      </span>
                      <h3 className="mt-1.5 text-base font-bold text-stone-900">
                        {don.food_name}
                      </h3>
                    </div>
                    <DonationStatusBadge status={don.status} />
                  </div>

                  <p className="mt-2 text-xs text-stone-600">
                    Donor: {don.donor_organization || don.donor_name} •{' '}
                    <span className="font-semibold text-stone-900">
                      {don.quantity} {don.quantity_unit}
                    </span>
                  </p>
                  <p className="mt-1 text-xs text-stone-500">
                    Deadline: {formatDateTime(don.collection_deadline)}
                  </p>
                </div>

                <div className="mt-4 border-t border-stone-100 pt-3">
                  <Link
                    to={`/admin/donations/${don.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Donation
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <PaginationBar
            page={result.page}
            totalPages={result.total_pages}
            hasPrev={result.has_prev}
            hasNext={result.has_next}
            onPageChange={(nextPage) => {
              setLoading(true)
              setFilters((p) => ({ ...p, page: nextPage }))
            }}
          />
        </>
      )}
    </div>
  )
}

export function ManageRequests() {
  const [filters, setFilters] = useState({ status: '', page: 1 })
  const [result, setResult] = useState({
    items: [],
    total: 0,
    page: 1,
    total_pages: 0,
    has_next: false,
    has_prev: false,
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadRequests = useCallback(async (activeFilters) => {
    setLoading(true)
    setError(null)
    try {
      const data = await getAdminRequests({
        ...activeFilters,
        page_size: PAGE_SIZE,
      })
      setResult(data)
    } catch (err) {
      setError(err.message || 'Unable to load requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getAdminRequests({ ...filters, page_size: PAGE_SIZE })
      .then((data) => {
        if (!active) return
        setResult(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load requests.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filters])

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Manage Requests
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Review NGO donation requests, assign volunteers, or intervene when required.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <div className="relative">
            <Filter className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <select
              aria-label="Filter requests by status"
              value={filters.status}
              onChange={(e) => {
                setLoading(true)
                setFilters({ status: e.target.value, page: 1 })
              }}
              className="rounded-xl border border-stone-300 bg-white py-2 pr-3 pl-9 text-sm text-stone-900 focus:border-amber-700 focus:outline-none"
            >
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <button
            type="button"
            onClick={() => loadRequests(filters)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 hover:bg-amber-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
          <span>Loading requests...</span>
        </div>
      ) : result.items.length === 0 ? (
        <EmptySectionState
          icon={ClipboardCheck}
          title="No requests found"
          description="No NGO donation requests match the selected filter."
          badge="Empty State"
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {result.items.map((req) => (
              <article
                key={req.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)]"
              >
                <div>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-bold text-stone-900">
                        {req.food_name}
                      </h3>
                      <p className="mt-0.5 text-xs text-stone-600">
                        NGO: {req.ngo_organization || req.ngo_name} • Donor:{' '}
                        {req.donor_name}
                      </p>
                    </div>
                    <RequestStatusBadge status={req.status} />
                  </div>

                  {req.request_message && (
                    <p className="mt-2.5 rounded-xl bg-[#FAF8F5] p-3 text-xs text-stone-700">
                      &ldquo;{req.request_message}&rdquo;
                    </p>
                  )}

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
                    <span>Requested {formatDateTime(req.requested_at)}</span>
                    <DonationStatusBadge status={req.donation_status} />
                  </div>
                </div>

                <div className="mt-4 border-t border-stone-100 pt-3">
                  <Link
                    to={`/admin/requests/${req.id}`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-800"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    Inspect Request
                  </Link>
                </div>
              </article>
            ))}
          </div>

          <PaginationBar
            page={result.page}
            totalPages={result.total_pages}
            hasPrev={result.has_prev}
            hasNext={result.has_next}
            onPageChange={(nextPage) => {
              setLoading(true)
              setFilters((p) => ({ ...p, page: nextPage }))
            }}
          />
        </>
      )}
    </div>
  )
}
