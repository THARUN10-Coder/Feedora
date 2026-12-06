const TASK_STATUS_STYLES = {
  assigned: {
    label: 'Assigned',
    classes: 'border-amber-300/70 bg-amber-100 text-amber-900',
  },
  collected: {
    label: 'Collected',
    classes: 'border-sky-200 bg-sky-50 text-sky-800',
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

function TaskStatusBadge({ status }) {
  const style = TASK_STATUS_STYLES[status] || {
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

export default TaskStatusBadge
