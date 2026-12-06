import { LogOut, Menu, UserCircle2 } from 'lucide-react'

function Navbar({ title, user, onMenuClick, onLogout }) {
  return (
    <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="flex items-center justify-between gap-2 px-4 py-3.5 sm:gap-4 sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={onMenuClick}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 transition hover:bg-amber-50 hover:text-amber-900 lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <div className="min-w-0">
            <h1 className="truncate text-base font-semibold tracking-tight text-stone-900 sm:text-lg">
              {title}
            </h1>
            {user?.role && (
              <p className="hidden text-xs capitalize text-stone-600 sm:block">
                {user.role} portal
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2 sm:gap-3">
          {user && (
            <div className="flex items-center gap-1.5 rounded-xl border border-amber-200/60 bg-amber-50/70 px-2.5 py-1.5 sm:gap-2 sm:px-3">
              <UserCircle2 className="h-4 w-4 shrink-0 text-amber-700" />
              <span className="max-w-20 truncate text-xs font-semibold text-stone-900 sm:max-w-44 sm:text-sm">
                {user.full_name}
              </span>
              <span className="hidden rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-amber-800 sm:inline-block">
                {user.role}
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onLogout}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-xs font-semibold text-stone-700 transition hover:border-amber-200 hover:bg-amber-50 hover:text-amber-900 sm:px-3 sm:text-sm"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  )
}

export default Navbar
