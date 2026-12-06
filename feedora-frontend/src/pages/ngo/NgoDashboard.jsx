import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  Loader2,
  Search,
  ShieldCheck,
  Truck,
} from 'lucide-react'
import DashboardCard from '../../components/DashboardCard'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import EmptySectionState from '../../components/EmptySectionState'
import { useAuth } from '../../hooks/useAuth'
import { verifyRoleAccess } from '../../services/authService'
import { browseAvailableDonations } from '../../services/donationService'
import { getNgoRequests } from '../../services/requestService'

function NgoDashboard() {
  const { user } = useAuth()
  const [rbacStatus, setRbacStatus] = useState('verifying')
  const [rbacMessage, setRbacMessage] = useState('')
  const [availableData, setAvailableData] = useState({ items: [], total: 0 })
  const [openRequestsCount, setOpenRequestsCount] = useState(null)
  const [loadingAvailable, setLoadingAvailable] = useState(true)
  const [availableError, setAvailableError] = useState(null)

  useEffect(() => {
    let active = true
    verifyRoleAccess('ngo')
      .then((res) => {
        if (!active) return
        setRbacStatus('verified')
        setRbacMessage(res.message)
      })
      .catch((err) => {
        if (!active) return
        setRbacStatus('error')
        setRbacMessage(err.message || 'Unable to verify role access.')
      })

    browseAvailableDonations({ page: 1, page_size: 3 })
      .then((data) => {
        if (!active) return
        setAvailableData(data)
        setAvailableError(null)
      })
      .catch((err) => {
        if (!active) return
        setAvailableError(err.message || 'Unable to load available donations.')
      })
      .finally(() => {
        if (!active) return
        setLoadingAvailable(false)
      })

    getNgoRequests()
      .then((reqs) => {
        if (!active) return
        const openCount = reqs.filter(
          (r) => r.status === 'pending' || r.status === 'approved',
        ).length
        setOpenRequestsCount(openCount)
      })
      .catch(() => {
        if (!active) return
        setOpenRequestsCount(0)
      })

    return () => {
      active = false
    }
  }, [])

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-200/60 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              NGO Workspace
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              Welcome back{user?.full_name ? `, ${user.full_name}` : ''}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">
              Discover available surplus food donations ordered by urgency so your
              organization can prioritize time-sensitive pickups.
            </p>
          </div>

          <Link
            to="/ngo/browse"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
          >
            <span>Browse Donations</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          {rbacStatus === 'verifying' && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-stone-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
              <span>Verifying ngo permissions...</span>
            </div>
          )}

          {rbacStatus === 'verified' && (
            <div className="inline-flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900">
              <CheckCircle2 className="h-3.5 w-3.5 text-amber-700" />
              <span>{rbacMessage}</span>
            </div>
          )}

          {rbacStatus === 'error' && (
            <div className="inline-flex items-center gap-2 rounded-lg bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800">
              <AlertCircle className="h-3.5 w-3.5 text-rose-600" />
              <span>{rbacMessage}</span>
            </div>
          )}
        </div>
      </section>

      {availableError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{availableError}</span>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          title="Available Donations"
          value={loadingAvailable ? '—' : availableData.total}
          subtitle="Active surplus food listings with upcoming deadlines."
          icon={Search}
        />
        <DashboardCard
          title="Open Requests"
          value={openRequestsCount === null ? '—' : openRequestsCount}
          subtitle="Pending and approved donation requests submitted by your NGO."
          icon={ClipboardList}
        />
        <DashboardCard
          title="Incoming Deliveries"
          emptyLabel="—"
          subtitle="Active volunteer deliveries bound for your NGO will appear here."
          icon={Truck}
          badge="Awaiting API"
        />
      </section>

      {loadingAvailable ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-10 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-4 w-4 animate-spin text-amber-700" />
          <span>Loading available donations...</span>
        </div>
      ) : availableData.items.length === 0 ? (
        <EmptySectionState
          icon={Building2}
          title="No donations are currently available"
          description="Urgent surplus food listings from donors will appear here as soon as they are published."
          badge="Empty State"
        />
      ) : (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <h3 className="text-base font-semibold text-stone-900">
              Most Urgent Available Donations
            </h3>
            <Link
              to="/ngo/browse"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              Browse all ({availableData.total})
            </Link>
          </div>

          <div className="divide-y divide-stone-100">
            {availableData.items.map((donation) => (
              <div
                key={donation.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <Link
                    to={`/ngo/browse/${donation.id}`}
                    className="text-sm font-semibold text-stone-900 hover:text-amber-700"
                  >
                    {donation.food_name}
                  </Link>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-stone-600">
                    <span>{donation.food_category}</span>
                    <span>•</span>
                    <span>
                      {donation.quantity} {donation.quantity_unit}
                    </span>
                    <span>•</span>
                    <CalendarClock className="h-3.5 w-3.5 text-amber-700" />
                    <span>
                      {new Date(donation.collection_deadline).toLocaleString()}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <DonationStatusBadge status={donation.status} />
                  <Link
                    to={`/ngo/browse/${donation.id}`}
                    className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                  >
                    View
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

export default NgoDashboard
