const TOKEN_KEY = 'feedora_access_token'

function decodeJwtPayload(token) {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=')
    return JSON.parse(atob(padded))
  } catch {
    return null
  }
}

export function isTokenExpired(token) {
  const payload = decodeJwtPayload(token)
  if (!payload || typeof payload.exp !== 'number') {
    return true
  }
  const nowInSeconds = Math.floor(Date.now() / 1000)
  return payload.exp <= nowInSeconds
}

export function getStoredToken() {
  try {
    const token = sessionStorage.getItem(TOKEN_KEY)
    if (!token) return null
    if (isTokenExpired(token)) {
      sessionStorage.removeItem(TOKEN_KEY)
      return null
    }
    return token
  } catch {
    return null
  }
}

export function setStoredToken(token) {
  try {
    if (!token || isTokenExpired(token)) {
      sessionStorage.removeItem(TOKEN_KEY)
      return false
    }
    sessionStorage.setItem(TOKEN_KEY, token)
    return true
  } catch {
    return false
  }
}

export function clearStoredToken() {
  try {
    sessionStorage.removeItem(TOKEN_KEY)
  } catch {
    // Ignore storage access errors in restricted environments
  }
}
