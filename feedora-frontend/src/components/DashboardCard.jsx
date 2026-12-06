function DashboardCard({
  title,
  value = null,
  emptyLabel = 'No data yet',
  subtitle,
  icon: Icon,
  badge,
  action,
  children,
}) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-5 shadow-[0_2px_12px_rgba(28,25,23,0.04)] transition hover:border-amber-200/80 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-sm font-semibold text-stone-600">{title}</h2>
            {badge && (
              <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                {badge}
              </span>
            )}
          </div>

          {value !== null && value !== undefined ? (
            <p className="mt-2.5 text-2xl font-bold tracking-tight text-stone-900">
              {value}
            </p>
          ) : (
            !children && (
              <p className="mt-2.5 text-sm font-medium text-stone-500">
                {emptyLabel}
              </p>
            )
          )}

          {subtitle && (
            <p className="mt-1.5 text-xs leading-relaxed text-stone-600">
              {subtitle}
            </p>
          )}
        </div>

        {Icon && (
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-amber-200/50 bg-amber-100/70 text-amber-700">
            <Icon className="h-5 w-5" />
          </span>
        )}
      </div>

      {children && <div className="mt-4">{children}</div>}
      {action && <div className="mt-4 pt-3 border-t border-stone-100">{action}</div>}
    </div>
  )
}

export default DashboardCard
