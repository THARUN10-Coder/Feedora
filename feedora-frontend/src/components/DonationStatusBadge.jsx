const STATUS_STYLES = {
  available: {
    label: 'Available',
    classes: 'border-amber-300/70 bg-amber-100 text-amber-900',
  },
  requested: {
    label: 'Requested',
    classes: 'border-sky-200 bg-sky-50 text-sky-800',
  },
  approved: {
    label: 'Approved',
    classes: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  collected: {
    label: 'Collected',
    classes: 'border-teal-200 bg-teal-50 text-teal-800',
  },
  delivered: {
    label: 'Delivered',
    classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  cancelled: {
    label: 'Cancelled',
    classes: 'border-stone-300 bg-stone-100 text-stone-600',
  },
}

function DonationStatusBadge({ status }) {
  const style = STATUS_STYLES[status] || {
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

export default DonationStatusBadge
