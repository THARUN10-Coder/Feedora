import { History } from 'lucide-react'

function AuditLogList({ logs, emptyMessage = 'No administrative actions recorded yet.' }) {
  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
      <div className="mb-4 flex items-center gap-2.5 border-b border-stone-100 pb-3">
        <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
          <History className="h-4 w-4" />
        </span>
        <h2 className="text-base font-bold text-stone-900">
          Administrative Audit Trail
        </h2>
      </div>

      {!logs || logs.length === 0 ? (
        <p className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 text-sm text-stone-600">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-3">
          {logs.map((entry) => (
            <div
              key={entry.id}
              className="rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4 text-xs"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="rounded-full bg-amber-100 px-2.5 py-0.5 font-semibold capitalize text-amber-900">
                  {entry.action.replace(/_/g, ' ')}
                </span>
                <span className="text-stone-500">
                  {new Date(entry.created_at).toLocaleString()}
                </span>
              </div>
              <p className="mt-2 font-medium text-stone-800">
                By: {entry.admin_email}
              </p>
              {entry.reason && (
                <p className="mt-1 text-stone-600">Reason: {entry.reason}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  )
}

export default AuditLogList
