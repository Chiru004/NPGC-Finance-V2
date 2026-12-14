import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'

import authService from '../services/authService'

import { clearCsrfToken } from '../services/api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {

  const [user, setUser] = useState(null)

  const [loading, setLoading] = useState(true)

  const [authError, setAuthError] = useState(null)

  // Check existing login session

  const initializeAuth = useCallback(async () => {

    setLoading(true)

    setAuthError(null)

    try {

      const currentUser =
        await authService.checkAuthentication()

      setUser(currentUser)

    } catch (error) {

      setUser(null)

      setAuthError(
        'Unable to connect to NPGC Finance. Please try again.'
      )

      console.error(
        'Authentication initialization failed:',
        error.message
      )

    } finally {

      setLoading(false)

    }

  }, [])

  // Restore login when website opens

  useEffect(() => {

    initializeAuth()

  }, [initializeAuth])

  // Handle expired sessions

  useEffect(() => {

    const handleUnauthorized = () => {

      clearCsrfToken()

      setUser(null)

      setAuthError(null)

    }

    window.addEventListener(
      'npgc:unauthorized',
      handleUnauthorized
    )

    return () => {

      window.removeEventListener(
        'npgc:unauthorized',
        handleUnauthorized
      )

    }

  }, [])

  // Login committee member

  const login = async (
    username,
    password,
    rememberMe = true
  ) => {

    setAuthError(null)

    const loggedInUser =
      await authService.login(
        username,
        password,
        rememberMe
      )

    if (loggedInUser?.authenticated !== true) {

      throw new Error(
        'Authentication could not be verified.'
      )

    }

    setUser(loggedInUser)

    return loggedInUser

  }

  // Logout committee member

  const logout = async () => {

    try {

      await authService.logout()

    } catch (error) {

      if (error.response?.status !== 401) {

        throw error

      }

    }

    clearCsrfToken()

    setUser(null)

    setAuthError(null)

  }

  // Refresh current member information

  const refreshUser = async () => {

    const currentUser =
      await authService.checkAuthentication()

    setUser(currentUser)

    return currentUser

  }

  const value = {

    user,

    loading,

    authError,

    isAuthenticated:
      user?.authenticated === true,

    login,

    logout,

    refreshUser,

    initializeAuth,

  }

  return (

    <AuthContext.Provider value={value}>

      {children}

    </AuthContext.Provider>

  )

}

// Custom hook for accessing authentication

export function useAuth() {

  const context = useContext(AuthContext)

  if (!context) {

    throw new Error(
      'useAuth must be used within AuthProvider'
    )

  }

  return context

}

export default AuthContext