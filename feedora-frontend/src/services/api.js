import axios from 'axios'
import { clearStoredToken, getStoredToken } from '../utils/tokenStorage'

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000'
).replace(/\/+$/, '')

export class ApiError extends Error {
  constructor(message, { status = null, details = null, isNetworkError = false } = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.details = details
    this.isNetworkError = isNetworkError
  }
}

let unauthorizedHandler = null

export function setUnauthorizedHandler(handler) {
  unauthorizedHandler = typeof handler === 'function' ? handler : null
}

const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
  responseType: 'json',
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
})

api.interceptors.request.use(
  (config) => {
    const token = getStoredToken()
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(new ApiError(error?.message || 'Request setup failed')),
)

function extractValidationDetail(detail) {
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail) && detail.length > 0) {
    return detail.map((item) => item?.msg || 'Invalid input').join('. ')
  }
  return null
}

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data, config } = error.response
      const requestUrl = config?.url || ''
      const isAuthCredentialAttempt =
        requestUrl.includes('/api/auth/login') ||
        requestUrl.includes('/api/auth/register')

      if (status === 401 && !isAuthCredentialAttempt) {
        clearStoredToken()
        if (unauthorizedHandler) {
          unauthorizedHandler('Your session has expired or is invalid. Please sign in again.')
        }
      }

      const message =
        data?.error?.message ||
        extractValidationDetail(data?.detail) ||
        data?.message ||
        `Request failed with status ${status}`
      const details = data?.error?.details || null
      return Promise.reject(new ApiError(message, { status, details }))
    }

    if (error.code === 'ECONNABORTED') {
      return Promise.reject(
        new ApiError('Request timed out while waiting for the backend server.', {
          isNetworkError: true,
        }),
      )
    }

    if (error.request) {
      return Promise.reject(
        new ApiError(
          'Unable to reach the backend server. Ensure FastAPI is running and CORS is enabled.',
          { isNetworkError: true },
        ),
      )
    }

    return Promise.reject(
      new ApiError(error?.message || 'An unexpected API error occurred.'),
    )
  },
)

export default api
