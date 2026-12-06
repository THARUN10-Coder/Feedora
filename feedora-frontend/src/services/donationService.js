import api from './api'

export async function createDonation(payload) {
  const response = await api.post('/api/donor/donations', payload)
  return response.data
}

export async function getMyDonations() {
  const response = await api.get('/api/donor/donations')
  return response.data
}

export async function getDonationById(donationId) {
  const response = await api.get(`/api/donor/donations/${donationId}`)
  return response.data
}

export async function updateDonation(donationId, payload) {
  const response = await api.patch(`/api/donor/donations/${donationId}`, payload)
  return response.data
}

export async function cancelDonation(donationId) {
  const response = await api.patch(`/api/donor/donations/${donationId}/cancel`)
  return response.data
}

export async function browseAvailableDonations(params = {}) {
  const cleanParams = {}
  if (params.search?.trim()) cleanParams.search = params.search.trim()
  if (params.category?.trim()) cleanParams.category = params.category.trim()
  if (params.quantity_unit?.trim()) {
    cleanParams.quantity_unit = params.quantity_unit.trim()
  }
  if (params.min_quantity !== undefined && params.min_quantity !== '') {
    cleanParams.min_quantity = Number(params.min_quantity)
  }
  if (params.pickup_area?.trim()) {
    cleanParams.pickup_area = params.pickup_area.trim()
  }
  if (params.page) cleanParams.page = params.page
  if (params.page_size) cleanParams.page_size = params.page_size

  const response = await api.get('/api/ngo/donations', { params: cleanParams })
  return response.data
}

export async function getAvailableDonationById(donationId) {
  const response = await api.get(`/api/ngo/donations/${donationId}`)
  return response.data
}

export async function getDonationRecommendations(donationId, payload = {}) {
  const response = await api.post(
    `/api/donor/donations/${donationId}/recommendations`,
    payload,
  )
  return response.data
}
