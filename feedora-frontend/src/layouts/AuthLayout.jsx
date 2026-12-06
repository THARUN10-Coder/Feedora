import { Link } from 'react-router-dom'
import { ArrowLeft, Building2, Leaf, Truck, Utensils } from 'lucide-react'

const highlights = [
  {
    title: 'Food Donors',
    description: 'Share surplus fresh meals before they expire.',
    icon: Utensils,
  },
  {
    title: 'Partner NGOs',
    description: 'Claim available donations for local communities.',
    icon: Building2,
  },
  {
    title: 'Volunteers',
    description: 'Coordinate timely pickups and safe deliveries.',
    icon: Truck,
  },
]

function AuthLayout({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-[#FAF8F5] text-stone-900">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2.5 text-stone-900 transition hover:opacity-85"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-700 text-white shadow-xs">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <span className="block text-base font-semibold leading-none">
                Feedora
              </span>
              <span className="text-xs text-stone-500">
                Smart Food Donation &amp; Waste Management
              </span>
            </div>
          </Link>

          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 transition hover:text-amber-700"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Home
          </Link>
        </div>

        <div className="my-auto grid gap-8 lg:grid-cols-12 lg:items-center">
          <aside className="hidden rounded-2xl bg-linear-to-br from-amber-800 via-amber-700 to-amber-600 p-8 text-white shadow-sm lg:col-span-5 lg:block">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-medium text-amber-50">
              <Leaf className="h-3.5 w-3.5" />
              Zero-Waste Food Rescue
            </div>

            <h2 className="mt-5 text-2xl font-bold tracking-tight">
              Every surplus meal rescued makes a measurable difference.
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-amber-50/90">
              Join restaurants, NGOs, and community volunteers working together to
              eliminate food waste and fight hunger.
            </p>

            <div className="mt-8 space-y-4">
              {highlights.map(({ title: itemTitle, description, icon: Icon }) => (
                <div
                  key={itemTitle}
                  className="flex items-start gap-3 rounded-xl bg-white/10 p-3.5"
                >
                  <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/15">
                    <Icon className="h-4 w-4 text-amber-50" />
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{itemTitle}</p>
                    <p className="text-xs text-amber-50/85">{description}</p>
                  </div>
                </div>
              ))}
            </div>
          </aside>

          <section className="lg:col-span-7">
            <div className="mx-auto w-full max-w-xl rounded-2xl border border-stone-200 bg-white p-6 shadow-[0_2px_12px_rgba(28,25,23,0.04)] sm:p-8">
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-stone-900">
                  {title}
                </h1>
                <p className="mt-1.5 text-sm text-stone-600">{subtitle}</p>
              </div>
              {children}
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}

export default AuthLayout
