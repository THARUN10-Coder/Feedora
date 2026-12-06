import api from './api'

export async function getVolunteerTasks() {
  const response = await api.get('/api/volunteer/tasks')
  return response.data
}

export async function getVolunteerTaskById(taskId) {
  const response = await api.get(`/api/volunteer/tasks/${taskId}`)
  return response.data
}

export async function markTaskCollected(taskId) {
  const response = await api.patch(`/api/volunteer/tasks/${taskId}/collect`)
  return response.data
}

export async function markTaskDelivered(taskId) {
  const response = await api.patch(`/api/volunteer/tasks/${taskId}/deliver`)
  return response.data
}
