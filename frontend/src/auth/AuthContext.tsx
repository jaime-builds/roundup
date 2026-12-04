// Authentication context. Loads the current user from /auth/me on mount and
// exposes login / logout.

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../api'
import type { User } from '../types'

interface AuthValue {
  user: User | null
  loading: boolean
  login: (username: string, password: string) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValue>({
  user: null,
  loading: true,
  login: async () => {},
  logout: async () => {},
})

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  // Set when Doorman signed us in (roundup.local.jaime.build): signing out
  // then goes to Doorman's sign-out page.
  const [logoutUrl, setLogoutUrl] = useState<string | null>(null)

  useEffect(() => {
    let active = true
    api.auth
      .me()
      .then((r) => {
        if (!active) return
        setUser(r.user)
        setLogoutUrl(r.logoutUrl ?? null)
      })
      .catch(() => active && setUser(null))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const login = async (username: string, password: string) => {
    const u = await api.auth.login(username, password)
    setLogoutUrl(null)
    setUser(u)
  }

  const logout = async () => {
    if (logoutUrl) {
      window.location.href = logoutUrl
      return
    }
    try {
      await api.auth.logout()
    } finally {
      setUser(null)
    }
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>
}

export const useAuth = () => useContext(AuthContext)
