import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  Search,
  User,
} from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const ngoNavItems = [
  { label: 'Dashboard', to: '/ngo', icon: LayoutDashboard, end: true },
  { label: 'Browse Donations', to: '/ngo/browse', icon: Search },
  { label: 'My Requests', to: '/ngo/requests', icon: ClipboardList },
  { label: 'Notifications', to: '/ngo/notifications', icon: Bell },
  { label: 'Profile', to: '/ngo/profile', icon: User },
]

function NgoLayout() {
  return (
    <DashboardLayout
      role="ngo"
      navItems={ngoNavItems}
      defaultTitle="NGO Dashboard"
    />
  )
}

export default NgoLayout
