import api, {
  refreshCsrfToken,
  clearCsrfToken,
} from './api'

// Login committee member

export const login = async (
  username,
  password,
  rememberMe = true
) => {

  clearCsrfToken()

  const csrf = await refreshCsrfToken()

  const formData = new URLSearchParams()

  formData.append('username', username.trim())

  formData.append('password', password)

  formData.append(
    csrf.parameterName || '_csrf',
    csrf.token
  )

  if (rememberMe) {

    formData.append('remember-me', 'true')

  }

  await api.post('/auth/login', formData, {

    headers: {

      'Content-Type':
        'application/x-www-form-urlencoded',

    },

  })

  // Spring Security refreshes CSRF after login

  clearCsrfToken()

  await refreshCsrfToken()

  return await getCurrentUser()

}

// Retrieve the currently logged-in committee member

export const getCurrentUser = async () => {

  const response = await api.get('/auth/me')

  return response.data

}

// Logout committee member

export const logout = async () => {

  await refreshCsrfToken()

  await api.post('/auth/logout')

  clearCsrfToken()

}

// Check whether the login session is still valid

export const checkAuthentication = async () => {

  try {

    const user = await getCurrentUser()

    if (user?.authenticated === true) {

      return user

    }

    return null

  } catch (error) {

    if (error.response?.status === 401) {

      clearCsrfToken()

      return null

    }

    throw error

  }

}

const authService = {

  login,

  logout,

  getCurrentUser,

  checkAuthentication,

}

export default authService