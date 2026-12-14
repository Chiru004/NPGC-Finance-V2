import { useState } from 'react'

import {
  Navigate,
  useNavigate,
  useLocation,
} from 'react-router-dom'

import {
  User,
  LockKeyhole,
  Eye,
  EyeOff,
  ShieldCheck,
  Wallet,
  ArrowRight,
  Moon,
  Sun,
  AlertCircle,
  LoaderCircle,
} from 'lucide-react'

import { motion } from 'framer-motion'

import { useAuth } from '../context/AuthContext'

import { useTheme } from '../context/ThemeContext'

import Footer from '../components/Footer'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/login.css'

export default function Login() {

  const {
    login,
    loading,
    isAuthenticated,
    authError,
  } = useAuth()

  const {
    isDarkMode,
    toggleTheme,
  } = useTheme()

  const navigate = useNavigate()

  const location = useLocation()

  const [username, setUsername] = useState('')

  const [password, setPassword] = useState('')

  const [rememberMe, setRememberMe] = useState(true)

  const [showPassword, setShowPassword] = useState(false)

  const [submitting, setSubmitting] = useState(false)

  const [error, setError] = useState('')

  const requestedLocation = location.state?.from

  const destination =
    requestedLocation?.pathname?.startsWith('/') &&
    !requestedLocation.pathname.startsWith('//') &&
    requestedLocation.pathname !== '/login'
      ? {
          pathname: requestedLocation.pathname,
          search: requestedLocation.search || '',
          hash: requestedLocation.hash || '',
        }
      : '/'


  // Check existing authentication

  if (loading) {

    return (

      <LoadingScreen
        message="Verifying your secure session..."
      />

    )

  }

  if (isAuthenticated) {

    return <Navigate to={destination} replace />

  }


  // Handle login form submission

  const handleSubmit = async (event) => {

    event.preventDefault()

    if (submitting) {
      return
    }

    setError('')

    if (!username.trim() || !password) {

      setError(
        'Please enter your username and password.'
      )

      return

    }

    setSubmitting(true)

    try {

      await login(
        username,
        password,
        rememberMe
      )

      setPassword('')

      navigate(destination, {
        replace: true,
      })

    } catch (err) {

      const status = err.response?.status

      if (status === 401) {

        setError(
          'Incorrect username or password. Please try again.'
        )

      } else if (status === 403) {

        setError(
          'Security verification failed. Please try again.'
        )

      } else if (status === 429) {

        setError(
          'Too many login attempts. Please try again later.'
        )

      } else {

        setError(
          'Unable to complete login. Please check your connection and try again.'
        )

      }

    } finally {

      setSubmitting(false)

    }

  }


  return (

    <main className="login-page">

      {/* Theme Switch */}

      <button

        type="button"

        className="login-theme-toggle"

        onClick={toggleTheme}

        aria-label={
          isDarkMode
            ? 'Switch to light mode'
            : 'Switch to dark mode'
        }

      >

        {isDarkMode
          ? <Sun size={21} />
          : <Moon size={21} />
        }

      </button>


      <div className="login-wrapper">

        <motion.div

          className="login-card"

          initial={{
            opacity: 0,
            y: 16,
          }}

          animate={{
            opacity: 1,
            y: 0,
          }}

          transition={{
            duration: 0.4,
          }}

        >

          {/* Branding Section */}

          <div className="login-brand">

            <div className="login-logo">

              <Wallet
                size={38}
                strokeWidth={1.7}
              />

            </div>

            <h1>NPGC Finance</h1>

            <p>

              Nagarampalem Ganesh Committee

            </p>

            <div className="login-brand-line" />

            <span>

              Committee Financial Management

            </span>

          </div>


          {/* Login Form */}

          <div className="login-form-section">

            <div className="login-welcome">

              <h2>Welcome Back</h2>

              <p>

                Sign in to your committee account

              </p>

            </div>


            {(error || authError) && (

              <div

                className="login-error"

                role="alert"

              >

                <AlertCircle size={19} />

                <span>
                  {error || authError}
                </span>

              </div>

            )}


            <form onSubmit={handleSubmit}>

              {/* Username */}

              <div className="form-group">

                <label

                  className="form-label"

                  htmlFor="username"

                >

                  Username

                </label>

                <div className="login-input-wrapper">

                  <User size={19} />

                  <input

                    id="username"

                    name="username"

                    type="text"

                    placeholder="Enter your username"

                    value={username}

                    onChange={(event) => {

                      setUsername(event.target.value)

                      setError('')

                    }}

                    autoComplete="username"

                    autoCapitalize="none"

                    spellCheck={false}

                    disabled={submitting}

                    required

                  />

                </div>

              </div>


              {/* Password */}

              <div className="form-group">

                <label

                  className="form-label"

                  htmlFor="password"

                >

                  Password

                </label>

                <div className="login-input-wrapper">

                  <LockKeyhole size={19} />

                  <input

                    id="password"

                    name="password"

                    type={
                      showPassword
                        ? 'text'
                        : 'password'
                    }

                    placeholder="Enter your password"

                    value={password}

                    onChange={(event) => {

                      setPassword(event.target.value)

                      setError('')

                    }}

                    autoComplete="current-password"

                    disabled={submitting}

                    required

                  />

                  <button

                    type="button"

                    className="password-toggle"

                    onClick={() =>
                      setShowPassword(
                        previous => !previous
                      )
                    }

                    aria-label={
                      showPassword
                        ? 'Hide password'
                        : 'Show password'
                    }

                  >

                    {showPassword
                      ? <EyeOff size={19} />
                      : <Eye size={19} />
                    }

                  </button>

                </div>

              </div>


              {/* Remember Me */}

              <label className="login-remember">

                <input

                  type="checkbox"

                  checked={rememberMe}

                  onChange={(event) =>
                    setRememberMe(
                      event.target.checked
                    )
                  }

                  disabled={submitting}

                />

                <span>

                  Remember me on this device

                </span>

              </label>


              {/* Submit Button */}

              <button

                type="submit"

                className="btn btn-primary login-submit"

                disabled={submitting}

              >

                {submitting ? (

                  <>

                    <LoaderCircle

                      size={20}

                      className="login-spinner"

                    />

                    Signing in...

                  </>

                ) : (

                  <>

                    Sign In

                    <ArrowRight size={20} />

                  </>

                )}

              </button>

            </form>


            {/* Security Notice */}

            <div className="login-security">

              <ShieldCheck size={20} />

              <div>

                <strong>

                  Secure Committee Access

                </strong>

                <p>

                  Authorized committee members only.

                </p>

              </div>

            </div>

            <p className="login-help">

              Unable to access your account?

              <br />

              Contact the committee administrator.

            </p>

          </div>

        </motion.div>

        <Footer />

      </div>

    </main>

  )

}