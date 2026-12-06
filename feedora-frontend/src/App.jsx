import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import { AuthProvider } from './context/AuthContext'
import AdminLayout from './layouts/AdminLayout'
import DonorLayout from './layouts/DonorLayout'
import NgoLayout from './layouts/NgoLayout'
import VolunteerLayout from './layouts/VolunteerLayout'
import DevStatus from './pages/DevStatus'
import Home from './pages/Home'
import Unauthorized from './pages/Unauthorized'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminDonationDetail from './pages/admin/AdminDonationDetail'
import AdminRequestDetail from './pages/admin/AdminRequestDetail'
import {
  ManageDonations,
  ManageRequests,
  ManageUsers,
} from './pages/admin/AdminSections'
import AdminUserDetail from './pages/admin/AdminUserDetail'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import DonorDashboard from './pages/donor/DonorDashboard'
import DonationDetail from './pages/donor/DonationDetail'
import { CreateDonation, DonorDonations } from './pages/donor/DonorSections'
import EditDonation from './pages/donor/EditDonation'
import NgoDashboard from './pages/ngo/NgoDashboard'
import NgoDonationDetail from './pages/ngo/NgoDonationDetail'
import { BrowseDonations, NgoRequests } from './pages/ngo/NgoSections'
import NotificationsPage from './pages/shared/NotificationsPage'
import ProfilePage from './pages/shared/ProfilePage'
import VolunteerDashboard from './pages/volunteer/VolunteerDashboard'
import { VolunteerTasks } from './pages/volunteer/VolunteerSections'
import VolunteerTaskDetail from './pages/volunteer/VolunteerTaskDetail'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/dev-status" element={<DevStatus />} />

          <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
            <Route path="/donor" element={<DonorLayout />}>
              <Route index element={<DonorDashboard />} />
              <Route path="donations" element={<DonorDonations />} />
              <Route path="donations/:donationId" element={<DonationDetail />} />
              <Route path="donations/:donationId/edit" element={<EditDonation />} />
              <Route path="create" element={<CreateDonation />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['ngo']} />}>
            <Route path="/ngo" element={<NgoLayout />}>
              <Route index element={<NgoDashboard />} />
              <Route path="browse" element={<BrowseDonations />} />
              <Route path="browse/:donationId" element={<NgoDonationDetail />} />
              <Route path="requests" element={<NgoRequests />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['volunteer']} />}>
            <Route path="/volunteer" element={<VolunteerLayout />}>
              <Route index element={<VolunteerDashboard />} />
              <Route path="tasks" element={<VolunteerTasks />} />
              <Route path="tasks/:taskId" element={<VolunteerTaskDetail />} />
              <Route path="notifications" element={<NotificationsPage />} />
              <Route path="profile" element={<ProfilePage />} />
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<AdminDashboard />} />
              <Route path="users" element={<ManageUsers />} />
              <Route path="users/:userId" element={<AdminUserDetail />} />
              <Route path="donations" element={<ManageDonations />} />
              <Route path="donations/:donationId" element={<AdminDonationDetail />} />
              <Route path="requests" element={<ManageRequests />} />
              <Route path="requests/:requestId" element={<AdminRequestDetail />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
