import {
  ClipboardCheck,
  LayoutDashboard,
  Package,
  Users,
} from 'lucide-react'
import DashboardLayout from './DashboardLayout'

const adminNavItems = [
  { label: 'Dashboard', to: '/admin', icon: LayoutDashboard, end: true },
  { label: 'Manage Users', to: '/admin/users', icon: Users },
  { label: 'Manage Donations', to: '/admin/donations', icon: Package },
  { label: 'Manage Requests', to: '/admin/requests', icon: ClipboardCheck },
]

function AdminLayout() {
  return (
    <DashboardLayout
      role="admin"
      navItems={adminNavItems}
      defaultTitle="Admin Dashboard"
    />
  )
}

export default AdminLayout
