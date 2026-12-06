import { Link } from 'react-router-dom'
import {
  ArrowRight,
  Building2,
  Clock,
  Leaf,
  LogOut,
  MapPin,
  ShieldCheck,
  Truck,
  UserCheck,
  Utensils,
} from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { getRoleHomePath } from '../utils/roleRoutes'

const roles = [
  {
    title: 'Food Donors',
    description:
      'Restaurants, caterers, and supermarkets can list surplus edible food before it goes to waste.',
    icon: Utensils,
    accent: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  {
    title: 'Partner NGOs',
    description:
      'Verified charitable organizations browse nearby surplus food and claim batches for communities.',
    icon: Building2,
    accent: 'bg-sky-50 text-sky-700 border-sky-200',
  },
  {
    title: 'Volunteers',
    description:
      'Local drivers and community helpers coordinate timely pickups and safe last-mile deliveries.',
    icon: Truck,
    accent: 'bg-amber-50 text-amber-700 border-amber-200',
  },
  {
    title: 'Administrators',
    description:
      'Platform moderators verify organizations, monitor food safety compliance, and track impact.',
    icon: ShieldCheck,
    accent: 'bg-violet-50 text-violet-700 border-violet-200',
  },
]

const workflowSteps = [
  {
    step: '01',
    title: 'List Surplus Food',
    description:
      'Donors post quantity, food type, and pickup window in seconds.',
    icon: Clock,
  },
  {
    step: '02',
    title: 'Match & Claim',
    description:
      'Nearby NGOs receive alerts and reserve available donations.',
    icon: MapPin,
  },
  {
    step: '03',
    title: 'Deliver Safely',
    description:
      'Volunteers complete pickup and handoff with real-time status updates.',
    icon: Truck,
  },
]

function Home() {
  const { user, isAuthenticated, logout } = useAuth()

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-stone-900">
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-700 text-white shadow-xs">
              <Leaf className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <span className="block truncate text-lg font-semibold tracking-tight text-stone-900">
                Feedora
              </span>
              <span className="hidden text-xs text-stone-500 sm:block">
                Smart Food Donation &amp; Waste Management
              </span>
            </div>
          </div>

          <nav className="flex shrink-0 items-center gap-3 text-sm font-medium text-stone-600 sm:gap-6">
            
            {isAuthenticated && user ? (
              <div className="flex items-center gap-2 sm:gap-3">
                <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-1 text-xs font-medium text-amber-900 sm:px-3">
                  <UserCheck className="h-3.5 w-3.5 shrink-0" />
                  <span className="max-w-20 truncate sm:max-w-32">{user.full_name}</span>
                  <span className="hidden capitalize text-amber-700 sm:inline">({user.role})</span>
                </span>
                <button
                  type="button"
                  onClick={() => logout()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-amber-50 sm:px-3"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Sign Out
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2 sm:gap-2.5">
                <Link
                  to="/login"
                  className="rounded-xl px-2.5 py-1.5 text-sm font-medium text-stone-700 transition hover:bg-amber-50 sm:px-3"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="rounded-xl bg-amber-700 px-3 py-1.5 text-sm font-semibold text-white shadow-xs transition hover:bg-amber-800 sm:px-3.5"
                >
                  Get Started
                </Link>
              </div>
            )}
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <section className="border-b border-stone-200 bg-white">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
            <div className="max-w-3xl">
              <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-amber-200 bg-amber-100 px-3 py-1 text-xs font-medium text-amber-900">
                <Leaf className="h-3.5 w-3.5 text-amber-700" />
                Zero-Waste Surplus Food Redistribution
              </div>

              <h1 className="text-3xl font-bold tracking-tight text-stone-900 sm:text-5xl">
                Connect surplus food with communities that need it most.
              </h1>

              <p className="mt-5 text-base leading-relaxed text-stone-600 sm:text-lg">
                Feedora streamlines coordination between food donors, NGOs, and
                volunteers so fresh surplus meals are rescued, tracked, and
                delivered before they expire.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  to={isAuthenticated && user ? getRoleHomePath(user.role) : '/register'}
                  className="inline-flex items-center gap-2 rounded-xl bg-amber-700 px-5 py-2.5 text-sm font-semibold capitalize text-white shadow-sm transition hover:bg-amber-800"
                >
                  {isAuthenticated && user ? `Open ${user.role} Portal` : 'Create an Account'}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#roles"
                  className="inline-flex items-center rounded-xl border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 transition hover:bg-amber-50"
                >
                  Explore Platform Roles
                </a>
              </div>
            </div>
          </div>
        </section>

        <section id="roles" className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Built for every participant
            </h2>
            <p className="mt-2 text-sm text-stone-600 sm:text-base">
              Dedicated workflows designed for donors, NGOs, volunteers, and
              system administrators.
            </p>
          </div>

          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {roles.map(({ title, description, icon: Icon, accent }) => (
              <div
                key={title}
                className="flex flex-col rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] transition hover:border-amber-200 hover:shadow-sm"
              >
                <div
                  className={`mb-4 inline-flex h-11 w-11 items-center justify-center rounded-xl border ${accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold text-stone-900">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-stone-600">
                  {description}
                </p>
              </div>
            ))}
          </div>
        </section>

        <section
          id="workflow"
          className="border-t border-stone-200 bg-white py-14"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl">
              <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                How redistribution works
              </h2>
              <p className="mt-2 text-sm text-stone-600 sm:text-base">
                A simple three-step rescue pipeline from kitchen to community.
              </p>
            </div>

            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {workflowSteps.map(({ step, title, description, icon: Icon }) => (
                <div
                  key={step}
                  className="rounded-2xl border border-stone-200 bg-[#FAF8F5] p-6"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold tracking-wider text-amber-700">
                      STEP {step}
                    </span>
                    <Icon className="h-5 w-5 text-amber-700" />
                  </div>
                  <h3 className="mt-4 text-base font-semibold text-stone-900">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-stone-600">
                    {description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-stone-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-6 text-xs text-stone-500 sm:flex-row sm:px-6 lg:px-8">
          <span>Feedora – Smart Food Donation and Waste Management Platform</span>
          <span>React + FastAPI + MongoDB + Smart NGO ML</span>
        </div>
      </footer>
    </div>
  )
}

export default Home
