import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  LogOut,
  Mail,
  ShieldCheck,
} from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../hooks/useAuth'
import { getRoleHomePath } from '../../utils/roleRoutes'

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function validateLogin(values) {
  const errors = {}

  if (!values.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  }

  return errors
}

function Login() {
  const location = useLocation()
  const navigate = useNavigate()
  const { user, isAuthenticated, isInitializing, authNotice, login, logout, clearAuthNotice } =
    useAuth()

  const prefilledEmail = location.state?.registeredEmail || ''
  const registrationSuccess = location.state?.successMessage || null
  const requestedFrom = location.state?.from?.pathname || null

  const [form, setForm] = useState({
    email: prefilledEmail,
    password: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [loginSuccess, setLoginSuccess] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleChange = (field) => (event) => {
    const value = event.target.value
    setForm((prev) => ({ ...prev, [field]: value }))
    setFieldErrors((prev) => {
      if (!prev[field]) return prev
      const next = { ...prev }
      delete next[field]
      return next
    })
    setSubmitError(null)
    if (authNotice) clearAuthNotice()
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError(null)
    setLoginSuccess(null)

    const errors = validateLogin(form)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const result = await login({
        email: form.email,
        password: form.password,
      })
      setForm((prev) => ({ ...prev, password: '' }))
      setLoginSuccess(`Signed in successfully as ${result.user.full_name}.`)
      const roleHome = getRoleHomePath(result.user.role)
      if (
        requestedFrom &&
        (requestedFrom === roleHome || requestedFrom.startsWith(`${roleHome}/`))
      ) {
        navigate(requestedFrom, { replace: true })
      }
    } catch (err) {
      setSubmitError(err.message || 'Sign in failed. Please check your credentials.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Sign in with your Feedora email and password."
    >
      {isInitializing && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 text-sm text-stone-700">
          <Loader2 className="h-4 w-4 animate-spin text-amber-700" />
          <span>Verifying active session...</span>
        </div>
      )}

      {authNotice && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
          <span>{authNotice}</span>
        </div>
      )}

      {registrationSuccess && !submitError && !loginSuccess && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{registrationSuccess}</span>
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      {isAuthenticated && user ? (
        <div className="space-y-4">
          <div
            role="status"
            className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900"
          >
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
            <div>
              <p className="text-sm font-semibold">
                {loginSuccess || 'You are currently signed in'}
              </p>
              <p className="mt-1 text-xs text-emerald-800">
                {user.full_name} ({user.email})
              </p>
              <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-700 px-2.5 py-0.5 text-xs font-medium capitalize text-white">
                <ShieldCheck className="h-3.5 w-3.5" />
                {user.role}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to={getRoleHomePath(user.role)}
              className="inline-flex flex-1 items-center justify-center rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold capitalize text-white transition hover:bg-amber-800"
            >
              Open {user.role} Portal
            </Link>
            <button
              type="button"
              onClick={() => {
                setLoginSuccess(null)
                logout()
              }}
              className="inline-flex items-center justify-center gap-2 rounded-xl border border-stone-300 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-amber-50"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label
              htmlFor="login-email"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="login-email"
                name="email"
                type="email"
                autoComplete="email"
                value={form.email}
                onChange={handleChange('email')}
                placeholder="asha@example.org"
                aria-invalid={Boolean(fieldErrors.email)}
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
            </div>
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.email}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="login-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={form.password}
                onChange={handleChange('password')}
                placeholder="Enter your password"
                aria-invalid={Boolean(fieldErrors.password)}
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-10 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-stone-400 transition hover:text-stone-600"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || isInitializing}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-65"
          >
            {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {isSubmitting ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-stone-600">
        Don&apos;t have an account?{' '}
        <Link
          to="/register"
          className="font-semibold text-amber-700 hover:text-amber-800"
        >
          Create one
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Login
