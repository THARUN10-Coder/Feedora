import { Building2, Calendar, Mail, MapPin, Phone, ShieldCheck, User } from 'lucide-react'
import DashboardCard from '../../components/DashboardCard'
import { useAuth } from '../../hooks/useAuth'

function ProfilePage() {
  const { user } = useAuth()

  if (!user) return null

  const formattedDate = user.created_at
    ? new Date(user.created_at).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      })
    : 'Not available'

  const details = [
    { label: 'Full Name', value: user.full_name, icon: User },
    { label: 'Email Address', value: user.email, icon: Mail },
    { label: 'Phone Number', value: user.phone, icon: Phone },
    { label: 'Role', value: user.role, icon: ShieldCheck, capitalize: true },
    {
      label: 'Organization',
      value: user.organization_name || 'Not specified',
      icon: Building2,
    },
    {
      label: 'Address',
      value: user.address || 'Not specified',
      icon: MapPin,
    },
    { label: 'Member Since', value: formattedDate, icon: Calendar },
  ]

  return (
    <div className="space-y-6">
      <DashboardCard
        title="Account Profile"
        subtitle="Authenticated account details retrieved from your active session."
        badge={user.is_active ? 'Active' : 'Inactive'}
        icon={User}
      >
        <div className="mt-2 grid gap-4 sm:grid-cols-2">
          {details.map(({ label, value, icon: Icon, capitalize }) => (
            <div
              key={label}
              className="flex items-start gap-3 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-4"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-medium text-stone-500">{label}</p>
                <p
                  className={`mt-0.5 truncate text-sm font-semibold text-stone-900 ${
                    capitalize ? 'capitalize' : ''
                  }`}
                >
                  {value}
                </p>
              </div>
            </div>
          ))}
        </div>
      </DashboardCard>
    </div>
  )
}

export default ProfilePage
