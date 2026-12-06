import { Link, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, LogOut, ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getRoleHomePath } from '../utils/roleRoutes'

function Unauthorized() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, logout } = useAuth()

  const attemptedPath = location.state?.attemptedPath
  const requiredRoles = location.state?.requiredRoles
  const homePath = user ? getRoleHomePath(user.role) : '/login'

  const handleLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] px-4 py-12 text-stone-900">
      <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-7 text-center shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-rose-50 text-rose-600">
          <ShieldAlert className="h-6 w-6" />
        </div>

        <h1 className="mt-4 text-xl font-bold text-stone-900">
          403 — Access Restricted
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-stone-600">
          {user ? (
            <>
              Your current role (<span className="font-semibold capitalize">{user.role}</span>)
              does not have permission to access{' '}
              {attemptedPath ? <code>{attemptedPath}</code> : 'this page'}.
            </>
          ) : (
            'You do not have permission to view this page.'
          )}
        </p>

        {Array.isArray(requiredRoles) && requiredRoles.length > 0 && (
          <p className="mt-2 text-xs text-stone-500">
            Required role: <span className="capitalize">{requiredRoles.join(', ')}</span>
          </p>
        )}

        <div className="mt-6 flex flex-col gap-2.5">
          <Link
            to={homePath}
            className="inline-flex items-center justify-center rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-amber-800"
          >
            {user ? `Go to ${user.role.toUpperCase()} Portal` : 'Go to Sign In'}
          </Link>
          <div className="flex items-center justify-center gap-4 pt-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-amber-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Home
            </Link>
            {user && (
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 text-sm font-medium text-rose-600 hover:text-rose-700"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Unauthorized
