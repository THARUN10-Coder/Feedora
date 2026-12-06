import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Clock,
  Loader2,
  Package,
  PlusCircle,
  ShieldCheck,
  Utensils,
} from 'lucide-react'
import DashboardCard from '../../components/DashboardCard'
import DonationStatusBadge from '../../components/DonationStatusBadge'
import EmptySectionState from '../../components/EmptySectionState'
import { useAuth } from '../../hooks/useAuth'
import { verifyRoleAccess } from '../../services/authService'
import { getMyDonations } from '../../services/donationService'

function DonorDashboard() {
  const { user } = useAuth()
  const [rbacStatus, setRbacStatus] = useState('verifying')
  const [rbacMessage, setRbacMessage] = useState('')
  const [donations, setDonations] = useState([])
  const [loadingDonations, setLoadingDonations] = useState(true)
  const [donationsError, setDonationsError] = useState(null)

  useEffect(() => {
    let active = true
    verifyRoleAccess('donor')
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

    getMyDonations()
      .then((items) => {
        if (!active) return
        setDonations(items)
        setDonationsError(null)
      })
      .catch((err) => {
        if (!active) return
        setDonationsError(err.message || 'Unable to load donation summary.')
      })
      .finally(() => {
        if (!active) return
        setLoadingDonations(false)
      })

    return () => {
      active = false
    }
  }, [])

  const activeCount = donations.filter(
    (d) => d.status === 'available' || d.status === 'requested',
  ).length
  const pendingPickupCount = donations.filter(
    (d) => d.status === 'approved' || d.status === 'collected',
  ).length
  const deliveredCount = donations.filter(
    (d) => d.status === 'delivered',
  ).length

  const recentDonations = donations.slice(0, 3)

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-200/60 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              Donor Workspace
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              Welcome back{user?.full_name ? `, ${user.full_name}` : ''}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">
              Publish surplus food listings, monitor pickup windows, and track
              your donation statuses in real time.
            </p>
          </div>

          <Link
            to="/donor/create"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
          >
            <span>Create Donation</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          {rbacStatus === 'verifying' && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-stone-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
              <span>Verifying donor permissions...</span>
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

      {donationsError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{donationsError}</span>
        </div>
      )}

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <DashboardCard
          title="Active Listings"
          value={loadingDonations ? '—' : activeCount}
          subtitle="Donations currently available or requested."
          icon={Package}
        />
        <DashboardCard
          title="Approved / In Transit"
          value={loadingDonations ? '—' : pendingPickupCount}
          subtitle="Approved or collected donations awaiting final delivery."
          icon={Clock}
        />
        <DashboardCard
          title="Completed Handoffs"
          value={loadingDonations ? '—' : deliveredCount}
          subtitle="Donations successfully delivered to partner NGOs."
          icon={Utensils}
        />
      </section>

      {loadingDonations ? (
        <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-10 text-sm text-stone-600">
          <Loader2 className="mr-2.5 h-4 w-4 animate-spin text-amber-700" />
          <span>Loading recent donations...</span>
        </div>
      ) : recentDonations.length === 0 ? (
        <EmptySectionState
          icon={PlusCircle}
          title="No donation activity yet"
          description="Create a surplus food donation to start connecting with nearby partner NGOs."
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
        <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <div className="mb-4 flex items-center justify-between gap-3 border-b border-stone-100 pb-3">
            <h3 className="text-base font-semibold text-stone-900">
              Recent Donations
            </h3>
            <Link
              to="/donor/donations"
              className="text-xs font-semibold text-amber-700 hover:text-amber-800"
            >
              View all ({donations.length})
            </Link>
          </div>

          <div className="divide-y divide-stone-100">
            {recentDonations.map((donation) => (
              <div
                key={donation.id}
                className="flex flex-wrap items-center justify-between gap-3 py-3.5 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <Link
                    to={`/donor/donations/${donation.id}`}
                    className="text-sm font-semibold text-stone-900 hover:text-amber-700"
                  >
                    {donation.food_name}
                  </Link>
                  <p className="mt-0.5 flex items-center gap-1.5 text-xs text-stone-600">
                    <span>
                      {donation.quantity} {donation.quantity_unit}
                    </span>
                    <span>•</span>
                    <CalendarClock className="h-3.5 w-3.5 text-amber-700" />
                    <span>
                      {new Date(donation.collection_deadline).toLocaleDateString()}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <DonationStatusBadge status={donation.status} />
                  <Link
                    to={`/donor/donations/${donation.id}`}
                    className="text-xs font-semibold text-amber-700 hover:text-amber-800"
                  >
                    Details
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

export default DonorDashboard
