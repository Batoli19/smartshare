import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { dataService, isDemoMode } from '../services/dataService'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    dataService
      .getCurrentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setLoading(false))
  }, [])

  const login = useCallback(async (email, password) => {
    const u = await dataService.signIn(email, password)
    setUser(u)
    dataService.logAudit({ userId: u.id, userName: u.name, action: 'auth.login', detail: 'Signed in' })
    return u
  }, [])

  const logout = useCallback(async () => {
    if (user) {
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'auth.logout', detail: 'Signed out' })
    }
    await dataService.signOut()
    setUser(null)
  }, [user])

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, isAdmin, isDemoMode }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
