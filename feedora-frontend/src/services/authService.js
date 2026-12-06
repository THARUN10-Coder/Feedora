import api from './api'

export async function registerUser({ fullName, email, phone, password, role }) {
  const response = await api.post('/api/auth/register', {
    full_name: fullName.trim(),
    email: email.trim().toLowerCase(),
    phone: phone.trim(),
    password,
    role,
  })
  return response.data
}

export async function loginUser({ email, password }) {
  const response = await api.post('/api/auth/login', {
    email: email.trim().toLowerCase(),
    password,
  })
  return response.data
}

export async function fetchCurrentUser() {
  const response = await api.get('/api/auth/me')
  return response.data
}

export async function verifyRoleAccess(role) {
  const response = await api.get(`/api/${role}/access`)
  return response.data
}
