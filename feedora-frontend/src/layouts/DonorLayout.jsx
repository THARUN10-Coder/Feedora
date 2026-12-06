import {
  Bell,
  LayoutDashboard,
  Package,
  PlusCircle,
  User,
} from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const donorNavItems = [
  { label: 'Dashboard', to: '/donor', icon: LayoutDashboard, end: true },
  { label: 'My Donations', to: '/donor/donations', icon: Package },
  { label: 'Create Donation', to: '/donor/create', icon: PlusCircle },
  { label: 'Notifications', to: '/donor/notifications', icon: Bell },
  { label: 'Profile', to: '/donor/profile', icon: User },
]

function DonorLayout() {
  return (
    <DashboardLayout
      role="donor"
      navItems={donorNavItems}
      defaultTitle="Donor Dashboard"
    />
  )
}

export default DonorLayout
