import { useCallback, useEffect, useState } from 'react'
import { AlertCircle, Bell, Check, CheckCircle2, Loader2, RefreshCw } from 'lucide-react'
import EmptySectionState from '../../components/EmptySectionState'
import {
  getMyNotifications,
  markNotificationRead,
} from '../../services/notificationService'

function formatDateTime(isoString) {
  if (!isoString) return '—'
  const date = new Date(isoString)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
}

function NotificationsPage() {
  const [notifications, setNotifications] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [markingId, setMarkingId] = useState(null)

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const items = await getMyNotifications()
      setNotifications(items)
    } catch (err) {
      setError(err.message || 'Unable to load notifications.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    getMyNotifications()
      .then((items) => {
        if (!active) return
        setNotifications(items)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load notifications.')
      })
      .finally(() => {
        if (!active) return
        setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  const handleMarkRead = async (notificationId) => {
    if (markingId) return
    setMarkingId(notificationId)
    try {
      const updated = await markNotificationRead(notificationId)
      setNotifications((prev) =>
        prev.map((item) => (item.id === notificationId ? updated : item)),
      )
    } catch (err) {
      setError(err.message || 'Unable to update notification status.')
    } finally {
      setMarkingId(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-2xl border border-stone-200 bg-white p-12 text-sm font-medium text-stone-600 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <Loader2 className="mr-2.5 h-5 w-5 animate-spin text-amber-700" />
        <span>Loading notifications...</span>
      </div>
    )
  }

  const unreadCount = notifications.filter((n) => !n.is_read).length

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-stone-900">
            Notifications
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Status alerts for volunteer assignments, food collection, delivery, and
            administrative updates.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {unreadCount > 0 && (
            <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              {unreadCount} unread
            </span>
          )}
          <button
            type="button"
            onClick={loadNotifications}
            className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition hover:bg-amber-50"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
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
            onClick={loadNotifications}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100"
          >
            Retry
          </button>
        </div>
      )}

      {notifications.length === 0 && !error ? (
        <EmptySectionState
          icon={Bell}
          title="No notifications yet"
          description="Alerts for volunteer assignments, pickups, deliveries, and admin actions will appear here automatically."
          badge="All Caught Up"
        />
      ) : (
        <div className="space-y-3">
          {notifications.map((item) => {
            const isBusy = markingId === item.id
            return (
              <article
                key={item.id}
                className={`rounded-2xl border p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)] transition ${
                  item.is_read
                    ? 'border-stone-200 bg-white'
                    : 'border-amber-200 bg-amber-50/50'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span
                      className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                        item.is_read
                          ? 'bg-stone-100 text-stone-600'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {item.is_read ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <Bell className="h-4 w-4" />
                      )}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-bold text-stone-900">
                          {item.title}
                        </h3>
                        {!item.is_read && (
                          <span className="rounded-full bg-amber-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-white">
                            New
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-stone-700">
                        {item.message}
                      </p>
                      <p className="mt-2 text-xs text-stone-500">
                        {formatDateTime(item.created_at)}
                      </p>
                    </div>
                  </div>

                  {!item.is_read && (
                    <button
                      type="button"
                      disabled={Boolean(markingId)}
                      onClick={() => handleMarkRead(item.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-semibold text-amber-900 transition hover:bg-amber-100 disabled:opacity-60"
                    >
                      {isBusy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Check className="h-3.5 w-3.5" />
                      )}
                      Mark as Read
                    </button>
                  )}
                </div>
              </article>
            )
          })}
        </div>
      )}
    </div>
  )
}

export default NotificationsPage
