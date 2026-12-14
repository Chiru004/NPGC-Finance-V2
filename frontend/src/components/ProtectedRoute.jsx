import {
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'

import {
  ShieldAlert,
  RefreshCw,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

import LoadingScreen from './LoadingScreen'

import Footer from './Footer'

export default function ProtectedRoute({ children }) {

  const {

    isAuthenticated,

    loading,

    authError,

    initializeAuth,

  } = useAuth()

  const location = useLocation()

  // Verify the existing login session

  if (loading) {

    return (

      <LoadingScreen
        message="Verifying your secure session..."
      />

    )

  }

  // Handle backend connection errors

  if (authError) {

    return (

      <div
        className="app-container"
        style={{

          display: 'flex',

          flexDirection: 'column',

          alignItems: 'center',

          justifyContent: 'center',

          padding: '24px',

          gap: '20px',

        }}
      >

        <div
          className="card card-elevated"
          role="alert"
          style={{

            width: '100%',

            maxWidth: '420px',

            textAlign: 'center',

            display: 'flex',

            flexDirection: 'column',

            alignItems: 'center',

            gap: '16px',

          }}
        >

          <ShieldAlert

            size={48}

            color="var(--gold-dark)"

          />

          <h2>Connection Unavailable</h2>

          <p
            style={{
              color: 'var(--text-secondary)',
            }}
          >

            {authError}

          </p>

          <button

            type="button"

            className="btn btn-primary btn-block"

            onClick={initializeAuth}

          >

            <RefreshCw size={18} />

            Try Again

          </button>

        </div>

        <Footer />

      </div>

    )

  }

  // Redirect unauthorized members to login

  if (!isAuthenticated) {

    return (

      <Navigate

        to="/login"

        replace

        state={{ from: location }}

      />

    )

  }

  // Allow authenticated members to access pages

  return children ?? <Outlet />

}