import { NavLink } from 'react-router-dom'
import { LogOut, Wheat, X } from 'lucide-react'

function Sidebar({ role, navItems, isOpen, onClose, onLogout }) {
  return (
    <>
      {isOpen && (
        <div
          onClick={onClose}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-stone-900/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        aria-label={`${role} navigation`}
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col border-r border-stone-200 bg-white shadow-sm transition-transform duration-200 ease-out lg:static lg:translate-x-0 lg:shadow-none ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-stone-200 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white shadow-xs">
              <Wheat className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-bold tracking-tight text-stone-900">
                Feedora
              </span>
              <span className="block text-xs font-medium capitalize text-amber-700">
                {role} Workspace
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="rounded-lg p-1.5 text-stone-500 transition hover:bg-amber-50 hover:text-stone-900 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map(({ label, to, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={Boolean(end)}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-amber-700 text-white shadow-xs'
                    : 'text-stone-600 hover:bg-amber-100/70 hover:text-stone-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <Icon
                    className={`h-4 w-4 shrink-0 ${
                      isActive ? 'text-amber-100' : 'text-stone-500'
                    }`}
                  />
                  <span>{label}</span>
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-stone-200 p-3">
          <button
            type="button"
            onClick={onLogout}
            className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium text-stone-600 transition hover:bg-amber-50 hover:text-amber-900"
          >
            <LogOut className="h-4 w-4 text-stone-500" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  )
}

export default Sidebar
