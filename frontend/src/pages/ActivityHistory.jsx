import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, History, Search,
  ChevronLeft, ChevronRight,
  UserCircle, Clock
} from 'lucide-react'

import api from '../services/api'
import { useYear } from '../context/YearContext'
import { formatDateTime } from '../utils/formatters'
import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/committee.css'

export default function ActivityHistory() {

  const { selectedYear } = useYear()

  return <ActivityContent key={selectedYear} />
}

function ActivityContent() {

  const {
    years,
    selectedYear,
    changeYear,
    loading: yearsLoading,
  } = useYear()

  const [data, setData] = useState(null)
  const [search, setSearch] = useState('')
  const [keyword, setKeyword] = useState('')
  const [entityType, setEntityType] = useState('')
  const [page, setPage] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setLoading(true)
    setError('')

    const params = {
      year: selectedYear,
      page,
      size: 20,
    }

    if (keyword.trim()) {
      params.search = keyword.trim()
    } else if (entityType) {
      params.entityType = entityType
    }

    api.get('/audit', {
      params,
      signal: controller.signal,
    })
      .then(response => {

        if (!controller.signal.aborted) {
          setData(response.data)
        }

      })
      .catch(() => {

        if (!controller.signal.aborted) {
          setError('Unable to load activity history.')
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => controller.abort()

  }, [selectedYear, page, keyword, entityType, reload])

  const activities = data?.activities || []

  const formatAction = action =>
    String(action || '')
      .toLowerCase()
      .replaceAll('_', ' ')
      .replace(/\b\w/g, char => char.toUpperCase())

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <History size={26} />

          <div>
            <h2>Activity History</h2>
            <p>Committee audit records</p>
          </div>

        </div>

        <select
          className="finance-year"
          aria-label="Festival year"
          value={selectedYear ?? ''}
          disabled={yearsLoading}
          onChange={e => changeYear(e.target.value)}
        >
          {!years.length && <option value="">No years</option>}
          {years.map(item => (
            <option key={item.year} value={item.year}>
              {item.year}
            </option>
          ))}
        </select>

      </div>

      <div className="finance-summary expense-summary">

        <p>Total Matching Activities</p>

        <h1>
          {loading || error ? '—' : data?.totalActivities ?? 0}
        </h1>

        <p>Festival Year {selectedYear || '—'}</p>

      </div>

      <form
        className="finance-toolbar"
        onSubmit={event => {

          event.preventDefault()

          setPage(0)
          setEntityType('')
          setKeyword(search.trim())

        }}
      >

        <div className="finance-search">

          <Search size={19} />

          <input
            aria-label="Search activities"
            placeholder="Search activity or member..."
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

        </div>

        <button className="btn btn-primary" type="submit">
          Search
        </button>

      </form>

      <select
        className="form-select"
        aria-label="Filter activities"
        value={entityType}
        onChange={event => {
          setKeyword('')
          setSearch('')
          setPage(0)
          setEntityType(event.target.value)
        }}
      >
        <option value="">All Activities</option>
        <option value="DONATION">Donations</option>
        <option value="EXPENSE">Expenses and Payments</option>
        <option value="BANK">Bank Details</option>
        <option value="GALLERY">Gallery</option>
      </select>

      {keyword && (

        <button
          className="btn btn-outline"
          onClick={() => {
            setSearch('')
            setKeyword('')
            setPage(0)
          }}
        >
          Clear Search: {keyword}
        </button>

      )}

      {yearsLoading || (selectedYear && loading) ? (

        <LoadingScreen fullScreen={false} />

      ) : !selectedYear ? (

        <div className="card empty-state">
          Select a festival year first.
        </div>

      ) : error ? (

        <div className="card empty-state">
          <p>{error}</p>
          <button
            className="btn btn-primary"
            onClick={() => setReload(value => value + 1)}
          >
            Try Again
          </button>
        </div>

      ) : !activities.length ? (

        <div className="card empty-state">
          <History size={42} />
          <h3>No activities found</h3>
        </div>

      ) : (

        <>

          <div className="finance-list">

            {activities.map(activity => (

              <article className="card audit-card" key={activity.id}>

                <div className="audit-icon">
                  <History size={22} />
                </div>

                <div className="audit-content">

                  <h3>{formatAction(activity.action)}</h3>

                  <p>{activity.description}</p>

                  <div className="audit-meta">

                    <span>
                      <UserCircle size={15} />
                      {activity.performedBy}
                    </span>

                    <span>
                      <Clock size={15} />
                      {formatDateTime(activity.createdAt)}
                    </span>

                  </div>

                </div>

              </article>

            ))}

          </div>

          <div className="finance-pagination">

            <button
              className="btn btn-outline"
              disabled={!data?.hasPrevious}
              aria-label="Previous page"
              onClick={() => setPage(value => value - 1)}
            >
              <ChevronLeft size={18} />
            </button>

            <span>
              Page {page + 1} of {Math.max(1, data?.totalPages || 1)}
            </span>

            <button
              className="btn btn-outline"
              disabled={!data?.hasNext}
              aria-label="Next page"
              onClick={() => setPage(value => value + 1)}
            >
              <ChevronRight size={18} />
            </button>

          </div>

        </>

      )}

    </div>

  )
}