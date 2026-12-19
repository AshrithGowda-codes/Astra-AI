import { create } from 'zustand'

export type UserRole = 'farmer' | 'buyer' | 'admin'

export interface User {
  id: number
  email: string
  full_name: string
  role: UserRole
  is_active: boolean
}

interface AuthState {
  user: User | null
  token: string | null
  isAuthenticated: boolean
  isHydrated: boolean
  login: (user: User, token: string) => void
  logout: () => void
  hydrate: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isHydrated: false,
  
  hydrate: () => {
    if (typeof window !== 'undefined') {
      let token = localStorage.getItem('token')
      let userStr = localStorage.getItem('user')

      // Migrate from sessionStorage if localStorage is empty
      if (!token || !userStr) {
        const sessionToken = sessionStorage.getItem('token')
        const sessionUser = sessionStorage.getItem('user')
        if (sessionToken && sessionUser) {
          token = sessionToken
          userStr = sessionUser
          localStorage.setItem('token', token)
          localStorage.setItem('user', userStr)
          sessionStorage.removeItem('token')
          sessionStorage.removeItem('user')
        }
      }

      if (token && userStr) {
        try {
          const user = JSON.parse(userStr) as User
          set({ user, token, isAuthenticated: true, isHydrated: true })
        } catch (e) {
          localStorage.removeItem('token')
          localStorage.removeItem('user')
          set({ user: null, token: null, isAuthenticated: false, isHydrated: true })
        }
      } else {
        set({ user: null, token: null, isAuthenticated: false, isHydrated: true })
      }
    } else {
        set({ isHydrated: true })
    }
  },

  login: (user: User, token: string) => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('token', token)
      localStorage.setItem('user', JSON.stringify(user))
    }
    set({ user, token, isAuthenticated: true, isHydrated: true })
  },
  
  logout: () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('user')
    }
    set({ user: null, token: null, isAuthenticated: false, isHydrated: true })
  },
}))
