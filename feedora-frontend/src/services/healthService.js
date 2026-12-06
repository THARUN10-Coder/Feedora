import api from './api'

export async function checkBackendHealth() {
  const response = await api.get('/api/health')
  return response.data
}
