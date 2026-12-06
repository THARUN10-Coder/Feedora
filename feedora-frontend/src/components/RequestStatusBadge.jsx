const REQUEST_STATUS_STYLES = {
  pending: {
    label: 'Pending',
    classes: 'border-amber-300/70 bg-amber-100 text-amber-900',
  },
  approved: {
    label: 'Approved',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  rejected: {
    label: 'Rejected',
    classes: 'border-rose-200 bg-rose-50 text-rose-700',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'border-stone-300 bg-stone-100 text-stone-600',
  },
}

function RequestStatusBadge({ status }) {
  const style = REQUEST_STATUS_STYLES[status] || {
    label: status || 'Unknown',
    classes: 'border-stone-200 bg-stone-100 text-stone-700',
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold capitalize ${style.classes}`}
    >
      {style.label}
    </span>
  )
}

export default RequestStatusBadge
