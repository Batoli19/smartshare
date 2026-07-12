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

  const register = useCallback(async ({ name, email, password, title }) => {
    const { user: u, pending } = await dataService.register({ name, email, password, title })
    dataService.logAudit({
      userId: u.id,
      userName: u.name,
      action: 'auth.register',
      detail: pending ? 'Requested access (pending approval)' : 'Created an account',
    })
    if (!pending) setUser(u)
    return { user: u, pending }
  }, [])

  const updateProfile = useCallback(
    async (patch) => {
      const u = await dataService.updateUser(user.id, patch)
      setUser(u)
      dataService.logAudit({ userId: u.id, userName: u.name, action: 'profile.update', detail: 'Updated their profile' })
      return u
    },
    [user]
  )

  const logout = useCallback(async () => {
    if (user) {
      await dataService.logAudit({ userId: user.id, userName: user.name, action: 'auth.logout', detail: 'Signed out' })
    }
    await dataService.signOut()
    setUser(null)
  }, [user])

  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateProfile, isAdmin, isDemoMode }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
