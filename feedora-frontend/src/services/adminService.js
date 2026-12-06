import api from './api'

function cleanQueryParams(params = {}) {
  const clean = {}
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      clean[key] = value
    }
  }
  return clean
}

export async function getAdminDashboard() {
  const response = await api.get('/api/admin/dashboard')
  return response.data
}

export async function getAdminUsers(params = {}) {
  const response = await api.get('/api/admin/users', {
    params: cleanQueryParams(params),
  })
  return response.data
}

export async function getAdminUserById(userId) {
  const response = await api.get(`/api/admin/users/${userId}`)
  return response.data
}

export async function updateAdminUserStatus(userId, { isActive, reason = null }) {
  const response = await api.patch(`/api/admin/users/${userId}/status`, {
    is_active: isActive,
    reason,
  })
  return response.data
}

export async function getAdminDonations(params = {}) {
  const response = await api.get('/api/admin/donations', {
    params: cleanQueryParams(params),
  })
  return response.data
}

export async function getAdminDonationById(donationId) {
  const response = await api.get(`/api/admin/donations/${donationId}`)
  return response.data
}

export async function cancelAdminDonation(donationId, reason) {
  const response = await api.patch(`/api/admin/donations/${donationId}/cancel`, {
    reason,
  })
  return response.data
}

export async function getAdminRequests(params = {}) {
  const response = await api.get('/api/admin/requests', {
    params: cleanQueryParams(params),
  })
  return response.data
}

export async function getAdminRequestById(requestId) {
  const response = await api.get(`/api/admin/requests/${requestId}`)
  return response.data
}

export async function interveneAdminRequest(requestId, { action, reason }) {
  const response = await api.patch(
    `/api/admin/requests/${requestId}/intervene`,
    { action, reason },
  )
  return response.data
}

export async function assignVolunteerTask({
  requestId,
  volunteerId,
  deliveryAddress = null,
}) {
  const payload = {
    request_id: requestId,
    volunteer_id: volunteerId,
  }
  if (deliveryAddress && deliveryAddress.trim()) {
    payload.delivery_address = deliveryAddress.trim()
  }
  const response = await api.post('/api/admin/tasks', payload)
  return response.data
}
