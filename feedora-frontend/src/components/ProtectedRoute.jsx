import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'

function ProtectedRoute({ allowedRoles, children }) {
  const location = useLocation()
  const { user, isAuthenticated, isInitializing } = useAuth()

  if (isInitializing) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF8F5] text-stone-700">
        <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-white px-5 py-3.5 text-sm font-medium shadow-[0_2px_12px_rgba(28,25,23,0.04)]">
          <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
          <span>Verifying session...</span>
        </div>
      </div>
    )
  }

  if (!isAuthenticated || !user) {
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  if (Array.isArray(allowedRoles) && !allowedRoles.includes(user.role)) {
    return (
      <Navigate
        to="/unauthorized"
        replace
        state={{
          attemptedPath: location.pathname,
          requiredRoles: allowedRoles,
        }}
      />
    )
  }

  return children || <Outlet />
}

export default ProtectedRoute
