function EmptySectionState({ icon: Icon, title, description, badge = 'Ready for API Integration', action }) {
  return (
    <div className="rounded-2xl border border-stone-200 bg-white p-8 text-center shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-12">
      {Icon && (
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-amber-200/60 bg-amber-100 text-amber-700">
          <Icon className="h-7 w-7" />
        </div>
      )}

      {badge && (
        <span className="mt-4 inline-flex rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
          {badge}
        </span>
      )}

      <h2 className="mt-3 text-xl font-bold tracking-tight text-stone-900">
        {title}
      </h2>
      <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-stone-600">
        {description}
      </p>

      {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
  )
}

export default EmptySectionState
