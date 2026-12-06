import {
  Bell,
  LayoutDashboard,
  Truck,
  User,
} from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const volunteerNavItems = [
  { label: 'Dashboard', to: '/volunteer', icon: LayoutDashboard, end: true },
  { label: 'My Tasks', to: '/volunteer/tasks', icon: Truck },
  { label: 'Notifications', to: '/volunteer/notifications', icon: Bell },
  { label: 'Profile', to: '/volunteer/profile', icon: User },
]

function VolunteerLayout() {
  return (
    <DashboardLayout
      role="volunteer"
      navItems={volunteerNavItems}
      defaultTitle="Volunteer Dashboard"
    />
  )
}

export default VolunteerLayout
