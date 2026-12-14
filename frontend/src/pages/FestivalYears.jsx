import { useState } from 'react'
import { Link } from 'react-router-dom'

import {
  ArrowLeft,
  CalendarDays,
  Plus,
  CircleCheck,
  Save,
  LoaderCircle,
  X,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useYear } from '../context/YearContext'

import { formatCurrency } from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/years.css'

export default function FestivalYears() {

  const {
    years,
    selectedYear,
    changeYear,
    refreshYears,
    loading,
    yearError,
  } = useYear()

  const [showForm, setShowForm] = useState(false)

  const [saving, setSaving] = useState(false)

  const [error, setError] = useState('')

  const [form, setForm] = useState({
    year: new Date().getFullYear() + 1,
    openingBalance: '0',
  })

  const openForm = () => {

    const latestYear = Math.max(
      new Date().getFullYear(),
      ...years.map(item => Number(item.year))
    )

    setForm({
      year: latestYear + 1,
      openingBalance: '0',
    })

    setError('')
    setShowForm(true)

  }

  const handleSubmit = async event => {

    event.preventDefault()

    if (saving) return

    const year = Number(form.year)
    const openingBalance = Number(form.openingBalance)

    if (
      !Number.isInteger(year) ||
      year < 2000 ||
      year > 2100
    ) {

      setError('Enter a valid festival year.')

      return

    }

    if (years.some(item => Number(item.year) === year)) {

      setError('This festival year already exists.')

      return

    }

    if (
      form.openingBalance.trim() === '' ||
      !Number.isFinite(openingBalance) ||
      openingBalance < 0
    ) {

      setError('Enter a valid opening balance.')

      return

    }

    setSaving(true)
    setError('')

    try {

      await api.post('/years', {

        year,

        openingBalance: form.openingBalance,

        active: true,

      })

      setShowForm(false)

      toast.success(
        `Festival year ${year} created successfully`
      )

      await refreshYears()

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Unable to confirm year creation. Refresh the list before retrying.'
      )

    } finally {

      setSaving(false)

    }

  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link
            to="/"
            className="icon-button"
            aria-label="Back"
          >
            <ArrowLeft size={22} />
          </Link>

          <CalendarDays size={26} />

          <div>

            <h2>Festival Years</h2>

            <p>Manage annual financial records</p>

          </div>

        </div>

        <button

          className="btn btn-gold"

          onClick={openForm}

          disabled={loading || saving}

        >

          <Plus size={19} />

          Add Year

        </button>

      </div>


      <div className="finance-summary expense-summary">

        <p>Total Festival Years</p>

        <h1>{years.length}</h1>

        <p>

          Currently selected: {selectedYear || 'None'}

        </p>

      </div>


      {loading ? (

        <LoadingScreen

          fullScreen={false}

          message="Loading festival years..."

        />

      ) : yearError ? (

        <div className="card empty-state">

          <p>{yearError}</p>

          <button

            className="btn btn-primary"

            onClick={refreshYears}

          >

            Try Again

          </button>

        </div>

      ) : (

        <div className="year-list">

          {years.map(item => (

            <article

              className={`card year-card ${
                Number(item.year) === selectedYear
                  ? 'year-card-selected'
                  : ''
              }`}

              key={item.year}

            >

              <div className="year-card-top">

                <div className="year-icon">

                  <CalendarDays size={29} />

                </div>

                <div className="year-information">

                  <h2>{item.year}</h2>

                  <p>Ganesh Festival</p>

                </div>

                <span

                  className={`status-label ${
                    item.active
                      ? 'status-paid'
                      : 'status-partial'
                  }`}

                >

                  {item.active ? 'Active' : 'Inactive'}

                </span>

              </div>

              <div className="year-opening">

                <p>Opening Balance</p>

                <h3 className="amount amount-donation">

                  {formatCurrency(item.openingBalance)}

                </h3>

              </div>

              {Number(item.year) === selectedYear ? (

                <button

                  className="btn btn-outline btn-block"

                  disabled

                >

                  <CircleCheck size={18} />

                  Currently Selected

                </button>

              ) : (

                <button

                  className="btn btn-primary btn-block"

                  onClick={() => {

                    if (changeYear(item.year)) {

                      toast.success(
                        `Switched to ${item.year}`
                      )

                    }

                  }}

                >

                  Select {item.year}

                </button>

              )}

            </article>

          ))}

          {!years.length && (

            <div className="card empty-state">

              <CalendarDays size={42} />

              <h3>No festival years available</h3>

              <button

                className="btn btn-primary"

                onClick={openForm}

              >

                Create First Year

              </button>

            </div>

          )}

        </div>

      )}


      {showForm && (

        <div className="year-modal-overlay">

          <form

            className="card year-modal"

            onSubmit={handleSubmit}

            role="dialog"

            aria-modal="true"

            aria-labelledby="year-modal-title"

          >

            <div className="year-modal-heading">

              <h2 id="year-modal-title">

                Add Festival Year

              </h2>

              <button

                type="button"

                className="icon-button"

                aria-label="Close"

                disabled={saving}

                onClick={() => setShowForm(false)}

              >

                <X size={23} />

              </button>

            </div>

            {error && (

              <div className="finance-error" role="alert">

                {error}

              </div>

            )}

            <div className="form-group">

              <label

                className="form-label"

                htmlFor="new-year"

              >

                Festival Year *

              </label>

              <input

                id="new-year"

                type="number"

                className="form-input"

                min="2000"

                max="2100"

                step="1"

                value={form.year}

                disabled={saving}

                onChange={event =>

                  setForm(previous => ({

                    ...previous,

                    year: event.target.value,

                  }))

                }

                required

              />

            </div>

            <div className="form-group">

              <label

                className="form-label"

                htmlFor="openingBalance"

              >

                Opening Balance (₹) *

              </label>

              <input

                id="openingBalance"

                type="number"

                className="form-input"

                min="0"

                step="0.01"

                value={form.openingBalance}

                disabled={saving}

                onChange={event =>

                  setForm(previous => ({

                    ...previous,

                    openingBalance: event.target.value,

                  }))

                }

                required

              />

            </div>

            <div className="finance-notice">

              A new year will have separate donations,
              expenses and reports. Enter any verified
              balance carried forward from the previous year.

            </div>

            <div className="form-actions">

              <button

                type="button"

                className="btn btn-outline"

                disabled={saving}

                onClick={() => setShowForm(false)}

              >

                Cancel

              </button>

              <button

                type="submit"

                className="btn btn-primary"

                disabled={saving}

              >

                {saving

                  ? <LoaderCircle
                      size={18}
                      className="finance-spin"
                    />

                  : <Save size={18} />

                }

                {saving ? 'Creating...' : 'Create Year'}

              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  )

}