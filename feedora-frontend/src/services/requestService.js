import api from './api'

export async function submitDonationRequest({ donationId, requestMessage = '' }) {
  const response = await api.post('/api/ngo/requests', {
    donation_id: donationId,
    request_message: requestMessage.trim(),
  })
  return response.data
}

export async function getNgoRequests() {
  const response = await api.get('/api/ngo/requests')
  return response.data
}

export async function getDonationRequests(donationId) {
  const response = await api.get(`/api/donor/donations/${donationId}/requests`)
  return response.data
}

export async function approveDonationRequest(requestId) {
  const response = await api.patch(`/api/donor/requests/${requestId}/approve`)
  return response.data
}

export async function rejectDonationRequest(requestId) {
  const response = await api.patch(`/api/donor/requests/${requestId}/reject`)
  return response.data
}
