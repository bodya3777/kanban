import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo, useState, type ReactNode } from 'react'

import { setUnauthorizedListener } from '../../api/client'
import { clearStoredToken, getStoredToken, setStoredToken } from '../../api/token'
import { AuthContext, type AuthContextValue } from './AuthContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(() => getStoredToken())
  const queryClient = useQueryClient()

  const value = useMemo<AuthContextValue>(
    () => ({
      isAuthenticated: token !== null,
      login: (newToken: string) => {
        setStoredToken(newToken)
        setToken(newToken)
      },
      logout: () => {
        clearStoredToken()
        setToken(null)
        queryClient.clear()
      },
    }),
    [token, queryClient],
  )

  useEffect(() => {
    setUnauthorizedListener(() => {
      setToken(null)
      queryClient.clear()
    })
    return () => setUnauthorizedListener(null)
  }, [queryClient])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
