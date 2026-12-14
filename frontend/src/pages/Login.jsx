import { useState } from 'react'

import {
  Wallet,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowLeft,
  LoaderCircle,
} from 'lucide-react'

import { Link } from 'react-router-dom'

import Footer from '../components/Footer'

import '../styles/login.css'

export default function Login() {

  const [pin, setPin] = useState('')

  const [showPin, setShowPin] = useState(false)

  const [loading, setLoading] = useState(false)

  const [error, setError] = useState('')


  // Unlock application using committee PIN

  const handleSubmit = async event => {

    event.preventDefault()

    if (loading || !/^[0-9]{6}$/.test(pin)) return

    setLoading(true)

    setError('')

    try {

      // Retrieve CSRF token

      const csrfResponse = await fetch(
        '/api/auth/csrf',
        {
          credentials: 'same-origin',
          cache: 'no-store',
        }
      )

      if (!csrfResponse.ok) {

        throw new Error(
          'Unable to connect to the server.'
        )

      }

      const csrf = await csrfResponse.json()


      // Prepare authentication request

      const body = new URLSearchParams()

      body.set('username', 'chirudeep')

      body.set('password', pin)

      body.set(
        csrf.parameterName || '_csrf',
        csrf.token
      )


      // Authenticate committee PIN

      const response = await fetch(
        '/api/auth/login',
        {
          method: 'POST',

          credentials: 'same-origin',

          headers: {

            'Content-Type':
              'application/x-www-form-urlencoded',

            [csrf.headerName]: csrf.token,

          },

          body,
        }
      )


      if (response.status === 401) {

        throw new Error(
          'Incorrect PIN. Please try again.'
        )

      }

      if (response.status === 429) {

        throw new Error(
          'Too many attempts. Please try again later.'
        )

      }

      if (!response.ok) {

        throw new Error(
          'Unable to unlock. Please try again.'
        )

      }


      // Verify authenticated session

      const sessionResponse = await fetch(
        '/api/auth/me',
        {
          credentials: 'same-origin',
          cache: 'no-store',
        }
      )

      if (!sessionResponse.ok) {

        throw new Error(
          'Unable to establish committee session.'
        )

      }

      const session = await sessionResponse.json()

      if (session.authenticated !== true) {

        throw new Error(
          'Unable to verify committee access.'
        )

      }


      // Open dashboard

      setPin('')

      window.location.replace('/')

    } catch (error) {

      setError(
        error.message ||
        'Unable to unlock application.'
      )

      setPin('')

    } finally {

      setLoading(false)

    }

  }


  return (

    <div

      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'center',
        alignItems: 'center',
        padding: '24px',
      }}

    >

      <div

        className="card"

        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '28px',
          textAlign: 'center',
          borderRadius: '24px',
        }}

      >

        {/* Application Logo */}

        <div

          style={{
            background: '#410f50',
            color: '#f4cf65',
            width: '76px',
            height: '76px',
            borderRadius: '22px',
            display: 'grid',
            placeItems: 'center',
            margin: '0 auto 20px',
          }}

        >

          <Wallet size={38} />

        </div>


        {/* Application Title */}

        <h1>NPGC Finance</h1>

        <p style={{ margin: '10px 0' }}>

          Nagarampalem Ganesh Committee

        </p>

        <h3 style={{ margin: '28px 0 10px' }}>

          Committee Access

        </h3>

        <p style={{ marginBottom: '24px' }}>

          Enter your 6-digit committee PIN
          to unlock all features.

        </p>


        {/* PIN Form */}

        <form onSubmit={handleSubmit}>

          <label htmlFor="committee-pin">

            Enter Committee PIN

          </label>

          <div

            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              border: '1px solid #b9b1bd',
              borderRadius: '12px',
              padding: '14px',
              margin: '12px 0',
            }}

          >

            <LockKeyhole size={22} />

            <input

              id="committee-pin"

              type={showPin ? 'text' : 'password'}

              inputMode="numeric"

              pattern="[0-9]{6}"

              minLength={6}

              maxLength={6}

              placeholder="••••••"

              value={pin}

              onChange={event => {

                setPin(
                  event.target.value
                    .replace(/\D/g, '')
                    .slice(0, 6)
                )

                setError('')

              }}

              autoComplete="off"

              autoFocus

              required

              disabled={loading}

              style={{
                width: '100%',
                minWidth: 0,
                border: 'none',
                outline: 'none',
                background: 'transparent',
                color: 'inherit',
                fontSize: '26px',
                letterSpacing: '10px',
                textAlign: 'center',
                fontWeight: 600,
              }}

            />


            {/* Show / Hide PIN */}

            <button

              type="button"

              className="icon-button"

              aria-label={
                showPin ? 'Hide PIN' : 'Show PIN'
              }

              onClick={() =>
                setShowPin(value => !value)
              }

            >

              {showPin

                ? <EyeOff size={20} />

                : <Eye size={20} />

              }

            </button>

          </div>


          {/* PIN Length Indicator */}

          <p

            style={{
              fontSize: '13px',
              opacity: 0.7,
              marginBottom: '16px',
            }}

          >

            {pin.length} / 6 digits

          </p>


          {/* Error Message */}

          {error && (

            <p

              role="alert"

              style={{
                color: '#d14343',
                margin: '12px 0',
                fontSize: '14px',
              }}

            >

              {error}

            </p>

          )}


          {/* Unlock Button */}

          <button

            type="submit"

            className="btn btn-primary btn-block"

            disabled={loading || pin.length !== 6}

            style={{
              width: '100%',
              minHeight: '48px',
              justifyContent: 'center',
            }}

          >

            {loading

              ? <LoaderCircle size={20} />

              : <LockKeyhole size={20} />

            }

            {loading

              ? 'Unlocking...'

              : 'Unlock NPGC Finance'

            }

          </button>

        </form>


        {/* Public Dashboard */}

        <Link

          to="/"

          className="btn btn-outline btn-block"

          style={{
            marginTop: '12px',
            width: '100%',
            justifyContent: 'center',
          }}

        >

          <ArrowLeft size={18} />

          Return to Dashboard

        </Link>

        <p

          style={{
            marginTop: '24px',
            fontSize: '12px',
            opacity: 0.7,
          }}

        >

          Authorized committee members only

        </p>

      </div>

      <Footer />

    </div>

  )

}