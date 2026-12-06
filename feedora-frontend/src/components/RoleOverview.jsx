import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  ShieldCheck,
} from 'lucide-react'
import DashboardCard from './DashboardCard'
import EmptySectionState from './EmptySectionState'
import { useAuth } from '../hooks/useAuth'
import { verifyRoleAccess } from '../services/authService'

function RoleOverview({
  role,
  headline,
  summary,
  primaryAction,
  statCards,
  emptyActivity,
}) {
  const { user } = useAuth()
  const [rbacStatus, setRbacStatus] = useState('verifying')
  const [rbacMessage, setRbacMessage] = useState('')

  useEffect(() => {
    let active = true
    verifyRoleAccess(role)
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
    return () => {
      active = false
    }
  }, [role])

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-amber-200/60 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-7">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold capitalize text-amber-800">
              <ShieldCheck className="h-3.5 w-3.5" />
              {role} Workspace
            </div>

            <h2 className="mt-3 text-xl font-bold tracking-tight text-stone-900 sm:text-2xl">
              {headline}
              {user?.full_name ? `, ${user.full_name}` : ''}
            </h2>
            <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-stone-600">
              {summary}
            </p>
          </div>

          {primaryAction && (
            <Link
              to={primaryAction.to}
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800"
            >
              <span>{primaryAction.label}</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        <div className="mt-5 border-t border-stone-100 pt-4">
          {rbacStatus === 'verifying' && (
            <div className="inline-flex items-center gap-2 text-xs font-medium text-stone-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-700" />
              <span>Verifying {role} permissions...</span>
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

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {statCards.map((card) => (
          <DashboardCard
            key={card.title}
            title={card.title}
            emptyLabel="—"
            subtitle={card.subtitle}
            icon={card.icon}
            badge="Awaiting API"
          />
        ))}
      </section>

      {emptyActivity && (
        <EmptySectionState
          icon={emptyActivity.icon}
          title={emptyActivity.title}
          description={emptyActivity.description}
          badge={emptyActivity.badge}
        />
      )}
    </div>
  )
}

export default RoleOverview
