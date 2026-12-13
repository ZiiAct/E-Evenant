import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react'

const AuthContext = createContext(null)

async function parseJsonSafely(res) {
  try {
    return await res.json()
  } catch {
    return null
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  const fetchMe = useCallback(async () => {
    try {
      const res = await fetch('/api/auth/me', {
        method: 'GET',
        credentials: 'include',
      })
      const data = await parseJsonSafely(res)
      return res.ok && data?.user ? data.user : null
    } catch {
      return null
    }
  }, [])

  const refreshAuth = useCallback(async () => {
    const nextUser = await fetchMe()
    setUser(nextUser)
    setIsLoading(false)
    return nextUser
  }, [fetchMe])

  useEffect(() => {
    let active = true
    localStorage.removeItem('ev-email')

    fetchMe().then((nextUser) => {
      if (!active) return
      setUser(nextUser)
      setIsLoading(false)
    })

    return () => {
      active = false
    }
  }, [fetchMe])

  const login = useCallback(async ({ identifier, password, rememberMe = false }) => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({
        identifier,
        password,
        rememberMe: Boolean(rememberMe),
      }),
    })
    const data = await parseJsonSafely(res)

    if (!res.ok) {
      const err = new Error(data?.error || 'Gagal masuk. Silakan coba lagi.')
      err.status = res.status
      err.fieldErrors = data?.fieldErrors
      err.code = data?.code
      throw err
    }

    setUser(data.user)
    return data.user
  }, [])

  const updateProfile = useCallback(async (profile) => {
    const res = await fetch('/api/auth/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(profile),
    })
    const data = await parseJsonSafely(res)

    if (!res.ok) {
      const err = new Error(data?.error || 'Gagal memperbarui profil.')
      err.status = res.status
      err.fieldErrors = data?.fieldErrors
      throw err
    }

    setUser(data.user)
    return data.user
  }, [])

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      })
    } finally {
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      login,
      updateProfile,
      logout,
      refreshAuth,
    }),
    [user, isLoading, login, updateProfile, logout, refreshAuth]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
