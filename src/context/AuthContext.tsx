import React, { createContext, useContext, useEffect, useState, useCallback } from 'react'
import pb from '@/lib/pocketbase/client'
import type { UserRecord } from '@/types/tickets'

interface AuthContextType {
  user: UserRecord | null
  token: string
  isAuthenticated: boolean
  isLoading: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  requestPasswordReset: (email: string) => Promise<void>
  refreshUser: () => Promise<void>
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserRecord | null>(
    pb.authStore.record as unknown as UserRecord | null,
  )
  const [token, setToken] = useState<string>(pb.authStore.token)
  const [isLoading, setIsLoading] = useState<boolean>(true)

  const refreshUser = useCallback(async () => {
    if (pb.authStore.isValid && pb.authStore.record) {
      try {
        const fresh = await pb
          .collection('users')
          .getOne<UserRecord>(pb.authStore.record.id, { requestKey: null })
        setUser(fresh)
      } catch {
        setUser(pb.authStore.record as unknown as UserRecord)
      }
    } else {
      setUser(null)
    }
  }, [])

  useEffect(() => {
    // Check initial auth state
    const init = async () => {
      if (pb.authStore.isValid && pb.authStore.record) {
        setToken(pb.authStore.token)
        await refreshUser()
      } else {
        // Auto authenticate with seeded admin if no credentials yet to provide seamless out-of-the-box experience
        try {
          const authData = await pb
            .collection('users')
            .authWithPassword('ciafal@ciafal.com.br', 'Skip@Pass')
          setUser(authData.record as unknown as UserRecord)
          setToken(authData.token)
        } catch {
          setUser(null)
          setToken('')
        }
      }
      setIsLoading(false)
    }

    init()

    const unsubscribe = pb.authStore.onChange((newToken, model) => {
      setToken(newToken)
      setUser(model as unknown as UserRecord | null)
    })

    return () => {
      unsubscribe()
    }
  }, [refreshUser])

  const login = async (email: string, password: string) => {
    const authData = await pb.collection('users').authWithPassword(email, password)
    setUser(authData.record as unknown as UserRecord)
    setToken(authData.token)
  }

  const logout = () => {
    pb.authStore.clear()
    setUser(null)
    setToken('')
  }

  const requestPasswordReset = async (email: string) => {
    await pb.collection('users').requestPasswordReset(email)
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!token && !!user,
        isLoading,
        login,
        logout,
        requestPasswordReset,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth deve ser utilizado dentro de um AuthProvider')
  }
  return context
}
