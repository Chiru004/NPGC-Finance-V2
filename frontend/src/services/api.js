import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  withCredentials: true,
  timeout: 60000,
})

let csrfToken = null
let csrfHeaderName = 'X-CSRF-TOKEN'

// Retrieve CSRF token from Spring Boot

export const refreshCsrfToken = async () => {

  const response = await api.get('/auth/csrf')

  csrfToken = response.data.token

  csrfHeaderName =
    response.data.headerName || 'X-CSRF-TOKEN'

  return response.data
}

// Clear the stored CSRF token

export const clearCsrfToken = () => {

  csrfToken = null

}

// Automatically include CSRF token for write requests

api.interceptors.request.use(

  async (config) => {

    const method = config.method?.toUpperCase()

    const protectedMethods = [
      'POST',
      'PUT',
      'PATCH',
      'DELETE',
    ]

    if (protectedMethods.includes(method)) {

      if (!csrfToken) {

        await refreshCsrfToken()

      }

      config.headers.set(
        csrfHeaderName,
        csrfToken
      )

    }

    return config

  },

  (error) => Promise.reject(error)

)

// Handle expired or unauthorized sessions

api.interceptors.response.use(

  (response) => response,

  (error) => {

    if (error.response?.status === 401) {

      clearCsrfToken()

      if (!error.config?.url?.includes('/auth/')) {

        window.dispatchEvent(
          new Event('npgc:unauthorized')
        )

      }

    }

    return Promise.reject(error)

  }

)

export default api