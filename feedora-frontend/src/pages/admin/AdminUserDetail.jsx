import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertCircle,
  ArrowLeft,
  Building2,
  Calendar,
  CheckCircle2,
  Loader2,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  User,
  UserCheck,
  UserX,
} from 'lucide-react'
import AuditLogList from '../../components/AuditLogList'
import { useAuth } from '../../hooks/useAuth'
import {
  getAdminUserById,
  updateAdminUserStatus,
} from '../../services/adminService'

function AdminUserDetail() {
  const { userId } = useParams()
  const { user: currentAdmin } = useAuth()
  const [detail, setDetail] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const [confirmToggle, setConfirmToggle] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)

  useEffect(() => {
    let active = true
    getAdminUserById(userId)
      .then((data) => {
        if (!active) return
        setDetail(data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load user details.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [userId])

  const handleToggleStatus = async () => {
    if (!detail || isUpdating) return
    setIsUpdating(true)
    setError(null)
    setNotice(null)
    try {
      await updateAdminUserStatus(userId, {
        isActive: !detail.user.is_active,
        reason: detail.user.is_active
          ? 'Deactivated by administrator'
          : 'Activated by administrator',
      })
      const refreshed = await getAdminUserById(userId)
      setDetail(refreshed)
      setConfirmToggle(false)
      setNotice(
        `Account ${refreshed.user.is_active ? 'activated' : 'deactivated'} successfully.`,
      )
    } catch (err) {
      setError(err.message || 'Unable to update account status.')
    } finally {
      setIsUpdating(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm text-stone-600">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading user details...</span>
      </div>
    )
  }

  if (error && !detail) {
    return (
      <div className="space-y-4">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Users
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
  const target = detail.user
  const isSelf = currentAdmin?.id === target.id

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/admin/users"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Manage Users
        </Link>

        {!isSelf &&
          (confirmToggle ? (
            <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5">
              <span className="text-xs font-medium text-stone-800">
                {target.is_active ? 'Deactivate user?' : 'Activate user?'}
              </span>
              <button
                type="button"
                disabled={isUpdating}
                onClick={handleToggleStatus}
                className="inline-flex items-center gap-1 rounded-lg bg-amber-700 px-3 py-1 text-xs font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
              >
                {isUpdating && <Loader2 className="h-3 w-3 animate-spin" />}
                Confirm
              </button>
              <button
                type="button"
                onClick={() => setConfirmToggle(false)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-medium text-stone-700"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmToggle(true)}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                target.is_active
                  ? 'border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-100'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
              }`}
            >
              {target.is_active ? (
                <>
                  <UserX className="h-4 w-4" />
                  Deactivate Account
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  Activate Account
                </>
              )}
            </button>
          ))}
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

      <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-5">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">
              {target.full_name}
            </h1>
            <p className="mt-1 text-sm text-stone-600">{target.email}</p>
          </div>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold capitalize text-amber-900">
              {target.role}
            </span>
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold ${
                target.is_active
                  ? 'bg-emerald-50 text-emerald-800'
                  : 'bg-rose-50 text-rose-700'
              }`}
            >
              {target.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>

        <dl className="mt-6 grid gap-4 sm:grid-cols-2">
          {[
            { label: 'Full Name', value: target.full_name, icon: User },
            { label: 'Email', value: target.email, icon: Mail },
            { label: 'Phone', value: target.phone, icon: Phone },
            { label: 'Role', value: target.role, icon: ShieldCheck },
            {
              label: 'Organization',
              value: target.organization_name || 'Not specified',
              icon: Building2,
            },
            {
              label: 'Address',
              value: target.address || 'Not specified',
              icon: MapPin,
            },
            {
              label: 'Joined',
              value: new Date(target.created_at).toLocaleString(),
              icon: Calendar,
            },
          ].map(({ label, value, icon: Icon }) => (
            <div
              key={label}
              className="flex items-start gap-3 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4"
            >
              <Icon className="mt-0.5 h-4 w-4 text-amber-700" />
              <div>
                <dt className="text-xs font-medium text-stone-500">{label}</dt>
                <dd className="mt-0.5 text-sm font-semibold capitalize text-stone-900">
                  {value}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </div>

      <AuditLogList logs={detail.audit_logs} />
    </div>
  )
}

export default AdminUserDetail
