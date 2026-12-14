import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  Wallet,
  HandCoins,
  Receipt,
  CircleCheck,
  CircleAlert,
  Plus,
  RefreshCw,
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'
import { useYear } from '../context/YearContext'

import api from '../services/api'

import { formatCurrency } from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/home.css'

export default function Home() {

  const { user } = useAuth()

  const {
    years,
    selectedYear,
    changeYear,
    isYearActive,
    loading: yearsLoading,
    yearError,
    refreshYears,
  } = useYear()

  const [dashboard, setDashboard] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setLoading(true)
    setDashboard(null)
    setError('')

    api.get('/dashboard', {
      params: { year: selectedYear },
      signal: controller.signal,
    })

      .then(response => {
        if (!controller.signal.aborted) {
          setDashboard(response.data)
        }
      })

      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to load financial records.')
        }
      })

      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()

  }, [selectedYear, reload])

  const statistics = [

    {
      label: 'Total Donations',
      amount: dashboard?.totalDonations,
      icon: HandCoins,
      type: 'donation',
      path: '/donations',
    },

    {
      label: 'Total Expenses',
      amount: dashboard?.totalExpenses,
      icon: Receipt,
      type: 'expense',
      path: '/expenses',
    },

    {
      label: 'Total Paid',
      amount: dashboard?.totalPaid,
      icon: CircleCheck,
      type: 'paid',
      path: '/expenses',
    },

    {
      label: 'Outstanding',
      amount: dashboard?.outstanding,
      icon: CircleAlert,
      type: 'outstanding',
      path: '/expenses?status=outstanding',
    },

  ]

  return (

    <div className="home-page">

      <section className="home-welcome">

        <div>
          <h2>
            Welcome, {user?.fullName || user?.username}!
          </h2>

          <p>Committee financial overview</p>
        </div>

        <select
          className="home-year-selector"
          aria-label="Festival year"
          value={selectedYear ?? ''}
          onChange={event => changeYear(event.target.value)}
          disabled={yearsLoading || years.length === 0}
        >

          {years.length === 0 && (
            <option value="">Select Year</option>
          )}

          {years.map(item => (
            <option key={item.year} value={item.year}>
              {item.year}
            </option>
          ))}

        </select>

      </section>

      {yearError ? (

        <div className="card empty-state">
          <CircleAlert size={35} />
          <p>{yearError}</p>

          <button
            className="btn btn-primary"
            onClick={refreshYears}
          >
            Try Again
          </button>
        </div>

      ) : yearsLoading ? (

        <LoadingScreen fullScreen={false} />

      ) : !selectedYear ? (

        <div className="card empty-state">
          <p>No festival years available.</p>
          <Link to="/years" className="btn btn-primary">
            Manage Festival Years
          </Link>
        </div>

      ) : loading ? (

        <LoadingScreen
          fullScreen={false}
          message="Loading financial overview..."
        />

      ) : error ? (

        <div className="card empty-state">
          <CircleAlert size={35} />
          <p>{error}</p>

          <button
            className="btn btn-primary"
            onClick={() => setReload(value => value + 1)}
          >
            <RefreshCw size={17} />
            Try Again
          </button>
        </div>

      ) : dashboard && (

        <>

          <section className="balance-card">

            <div className="balance-heading">

              <div>
                <p>Current Balance</p>
                <span>Available committee funds</span>
              </div>

              <Wallet size={32} />

            </div>

            <h1 className="balance-amount">

              {formatCurrency(dashboard.availableBalance)}

            </h1>

            <div className="balance-bottom">
              <span>Festival Year {selectedYear}</span>

              <button
                className="icon-button"
                aria-label="Refresh dashboard"
                onClick={() => setReload(value => value + 1)}
              >
                <RefreshCw size={18} />
              </button>
            </div>

          </section>

          <section className="financial-grid">

            {statistics.map(item => {

              const Icon = item.icon

              return (

                <Link
                  to={item.path}
                  key={item.type}
                  className={`stat-card stat-${item.type}`}
                >

                  <Icon size={27} strokeWidth={1.8} />

                  <p>{item.label}</p>

                  <h2 className="amount">
                    {formatCurrency(item.amount)}
                  </h2>

                </Link>

              )

            })}

          </section>

          {isYearActive ? (

            <section className="home-actions">

              <Link
                to="/donations/add"
                className="btn btn-primary"
              >
                <Plus size={21} />
                Add Donation
              </Link>

              <Link
                to="/expenses/add"
                className="btn btn-gold"
              >
                <Plus size={21} />
                Add Expense
              </Link>

            </section>

          ) : (

            <div className="card">
              This festival year is available for viewing only.
            </div>

          )}

        </>

      )}

    </div>

  )

}