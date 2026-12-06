import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  Phone,
  Truck,
  User,
  Utensils,
} from 'lucide-react'
import AuthLayout from '../../layouts/AuthLayout'
import { useAuth } from '../../hooks/useAuth'

const ROLE_OPTIONS = [
  {
    value: 'donor',
    label: 'Donor',
    description: 'Donate surplus food',
    icon: Utensils,
  },
  {
    value: 'ngo',
    label: 'NGO',
    description: 'Claim meals for communities',
    icon: Building2,
  },
  {
    value: 'volunteer',
    label: 'Volunteer',
    description: 'Deliver rescued food',
    icon: Truck,
  },
]

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_REGEX = /^[+\d\s()-]{7,20}$/

function validateRegistration(values) {
  const errors = {}

  if (!values.fullName.trim()) {
    errors.fullName = 'Full name is required.'
  } else if (values.fullName.trim().length < 2) {
    errors.fullName = 'Full name must be at least 2 characters.'
  }

  if (!values.email.trim()) {
    errors.email = 'Email address is required.'
  } else if (!EMAIL_REGEX.test(values.email.trim())) {
    errors.email = 'Enter a valid email address.'
  }

  if (!values.phone.trim()) {
    errors.phone = 'Phone number is required.'
  } else if (!PHONE_REGEX.test(values.phone.trim())) {
    errors.phone = 'Enter a valid phone number (7–20 characters).'
  }

  if (!['donor', 'ngo', 'volunteer'].includes(values.role)) {
    errors.role = 'Please select a valid role.'
  }

  if (!values.password) {
    errors.password = 'Password is required.'
  } else if (values.password.length < 8) {
    errors.password = 'Password must be at least 8 characters.'
  } else if (!values.password.trim()) {
    errors.password = 'Password cannot be whitespace only.'
  }

  if (!values.confirmPassword) {
    errors.confirmPassword = 'Please confirm your password.'
  } else if (values.confirmPassword !== values.password) {
    errors.confirmPassword = 'Passwords do not match.'
  }

  return errors
}

function Register() {
  const navigate = useNavigate()
  const { register } = useAuth()

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    role: 'donor',
    password: '',
    confirmPassword: '',
  })
  const [fieldErrors, setFieldErrors] = useState({})
  const [submitError, setSubmitError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirmPassword, setShowConfirmPassword] = useState(false)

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
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSubmitError(null)
    setSuccessMessage(null)

    const errors = validateRegistration(form)
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setIsSubmitting(true)
    try {
      const createdUser = await register({
        fullName: form.fullName,
        email: form.email,
        phone: form.phone,
        password: form.password,
        role: form.role,
      })

      const msg = `Account created for ${createdUser.email}. You can now sign in.`
      setSuccessMessage(msg)
      navigate('/login', {
        replace: true,
        state: {
          registeredEmail: createdUser.email,
          successMessage: msg,
        },
      })
    } catch (err) {
      setSubmitError(err.message || 'Unable to create account. Please try again.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Feedora as a food donor, partner NGO, or volunteer."
    >
      {submitError && (
        <div
          role="alert"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
          <span>{submitError}</span>
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mb-5 flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3.5 text-sm text-emerald-800"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="register-full-name"
            className="mb-1.5 block text-sm font-medium text-stone-700"
          >
            Full name
          </label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              id="register-full-name"
              name="fullName"
              type="text"
              autoComplete="name"
              value={form.fullName}
              onChange={handleChange('fullName')}
              placeholder="Asha Rao"
              aria-invalid={Boolean(fieldErrors.fullName)}
              className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
            />
          </div>
          {fieldErrors.fullName && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.fullName}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="register-email"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Email address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="register-email"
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
              htmlFor="register-phone"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Phone number
            </label>
            <div className="relative">
              <Phone className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="register-phone"
                name="phone"
                type="tel"
                autoComplete="tel"
                value={form.phone}
                onChange={handleChange('phone')}
                placeholder="+91 98765 43210"
                aria-invalid={Boolean(fieldErrors.phone)}
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-3 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
            </div>
            {fieldErrors.phone && (
              <p className="mt-1 text-xs text-rose-600">{fieldErrors.phone}</p>
            )}
          </div>
        </div>

        <div>
          <span className="mb-1.5 block text-sm font-medium text-stone-700">
            Select your role
          </span>
          <div className="grid gap-2.5 sm:grid-cols-3">
            {ROLE_OPTIONS.map(({ value, label, description, icon: Icon }) => {
              const selected = form.role === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => {
                    setForm((prev) => ({ ...prev, role: value }))
                    setFieldErrors((prev) => {
                      if (!prev.role) return prev
                      const next = { ...prev }
                      delete next.role
                      return next
                    })
                  }}
                  aria-pressed={selected}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    selected
                      ? 'border-amber-700 bg-amber-50/80 ring-2 ring-amber-700/15'
                      : 'border-stone-200 bg-white hover:border-stone-300 hover:bg-amber-50/40'
                  }`}
                >
                  <Icon
                    className={`h-4 w-4 ${
                      selected ? 'text-amber-700' : 'text-stone-500'
                    }`}
                  />
                  <span className="mt-2 text-sm font-semibold text-stone-900">
                    {label}
                  </span>
                  <span className="mt-0.5 text-xs text-stone-600">
                    {description}
                  </span>
                </button>
              )
            })}
          </div>
          {fieldErrors.role && (
            <p className="mt-1 text-xs text-rose-600">{fieldErrors.role}</p>
          )}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="register-password"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="register-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.password}
                onChange={handleChange('password')}
                placeholder="Min. 8 characters"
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

          <div>
            <label
              htmlFor="register-confirm-password"
              className="mb-1.5 block text-sm font-medium text-stone-700"
            >
              Confirm password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-stone-400" />
              <input
                id="register-confirm-password"
                name="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={handleChange('confirmPassword')}
                placeholder="Re-enter password"
                aria-invalid={Boolean(fieldErrors.confirmPassword)}
                className="w-full rounded-xl border border-stone-300 bg-white py-2.5 pr-10 pl-9 text-sm text-stone-900 placeholder-stone-400 transition focus:border-amber-700 focus:ring-2 focus:ring-amber-700/15 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword((prev) => !prev)}
                aria-label={
                  showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'
                }
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded p-1 text-stone-400 transition hover:text-stone-600"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {fieldErrors.confirmPassword && (
              <p className="mt-1 text-xs text-rose-600">
                {fieldErrors.confirmPassword}
              </p>
            )}
          </div>
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-amber-800 disabled:cursor-not-allowed disabled:opacity-65"
        >
          {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {isSubmitting ? 'Creating account...' : 'Create Account'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-stone-600">
        Already have an account?{' '}
        <Link
          to="/login"
          className="font-semibold text-amber-700 hover:text-amber-800"
        >
          Sign in
        </Link>
      </p>
    </AuthLayout>
  )
}

export default Register
