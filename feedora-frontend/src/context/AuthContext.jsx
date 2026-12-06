import { useCallback, useEffect, useMemo, useState } from 'react'
import { AuthContext } from './authContextValue'
import { setUnauthorizedHandler } from '../services/api'
import { fetchCurrentUser, loginUser, registerUser } from '../services/authService'
import {
  clearStoredToken,
  getStoredToken,
  setStoredToken,
} from '../utils/tokenStorage'

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isInitializing, setIsInitializing] = useState(() => Boolean(getStoredToken()))
  const [authNotice, setAuthNotice] = useState(null)

  const logout = useCallback((notice = null) => {
    clearStoredToken()
    setUser(null)
    setAuthNotice(notice)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler((message) => {
      setUser(null)
      setAuthNotice(message)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  useEffect(() => {
    let active = true
    const token = getStoredToken()
    if (!token) {
      return undefined
    }

    fetchCurrentUser()
      .then((currentUser) => {
        if (!active) return
        setUser(currentUser)
      })
      .catch(() => {
        if (!active) return
        clearStoredToken()
        setUser(null)
      })
      .finally(() => {
        if (!active) return
        setIsInitializing(false)
      })

    return () => {
      active = false
    }
  }, [])

  const login = useCallback(async (credentials) => {
    setAuthNotice(null)
    const data = await loginUser(credentials)
    const stored = setStoredToken(data.access_token)
    if (!stored) {
      throw new Error('Received an invalid or expired authentication token.')
    }
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async (payload) => {
    setAuthNotice(null)
    return registerUser(payload)
  }, [])

  const clearAuthNotice = useCallback(() => {
    setAuthNotice(null)
  }, [])

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isInitializing,
      authNotice,
      login,
      register,
      logout,
      clearAuthNotice,
    }),
    [user, isInitializing, authNotice, login, register, logout, clearAuthNotice],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
