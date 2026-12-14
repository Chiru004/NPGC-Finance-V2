import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  HandCoins,
  Plus,
  Search,
  MoreVertical,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Trash2,
  LoaderCircle,
} from 'lucide-react'

import { useYear } from '../context/YearContext'

import api from '../services/api'

import useCorrectionPermission from '../hooks/useCorrectionPermission'

import { deleteDonation } from '../services/correctionService'

import {
  formatCurrency,
  formatDate,
} from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'

export default function Donations() {

  const {
    years,
    selectedYear,
    changeYear,
    isYearActive,
    loading: yearsLoading,
    yearError,
    refreshYears,
  } = useYear()

  const canCorrect = useCorrectionPermission()

  const [donations, setDonations] = useState([])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('ALL')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [page, setPage] = useState(1)
  const [expandedId, setExpandedId] = useState(null)
  const [reload, setReload] = useState(0)
  const [deletingId, setDeletingId] = useState(null)
  const [loadedYear, setLoadedYear] = useState(null)

  const pageSize = 10

  // Load donations

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setLoading(true)
    setError('')
    setDonations([])
    setLoadedYear(null)
    setPage(1)
    setExpandedId(null)

    api.get('/donations', {

      params: { year: selectedYear },

      signal: controller.signal,

    })

      .then(response => {

        if (!controller.signal.aborted) {

          setDonations(response.data)

          setLoadedYear(selectedYear)

        }

      })

      .catch(() => {

        if (!controller.signal.aborted) {

          setError('Unable to load donations.')

        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {

          setLoading(false)

        }

      })

    return () => controller.abort()

  }, [selectedYear, reload])


  // Delete donation

  const handleDeleteDonation = async donation => {

    if (
      deletingId !== null ||
      !canCorrect ||
      !isYearActive ||
      loadedYear !== selectedYear
    ) return

    setDeletingId(donation.id)

    try {

      const success = await deleteDonation(donation)

      if (success) {

        setDonations(previous =>
          previous.filter(
            item => item.id !== donation.id
          )
        )

        setExpandedId(null)

        setReload(value => value + 1)

      }

    } finally {

      setDeletingId(null)

    }

  }


  // Calculate total donations in paise

  const totalDonations = donations.reduce(
    (total, donation) =>
      total + Math.round(Number(donation.amount || 0) * 100),
    0
  ) / 100


  // Search and filter donations

  const filteredDonations = donations.filter(donation => {

    const keyword = search.trim().toLowerCase()

    const matchesSearch = [
      donation.donorName,
      donation.purpose,
      donation.receivedBy,
      donation.phoneNumber,
    ].some(value =>
      String(value || '').toLowerCase().includes(keyword)
    )

    const matchesFilter =
      filter === 'ALL' ||
      donation.paymentMethod === filter

    return matchesSearch && matchesFilter

  })


  // Pagination

  const totalPages = Math.max(
    1,
    Math.ceil(filteredDonations.length / pageSize)
  )

  const currentPage = Math.min(page, totalPages)

  const visibleDonations = filteredDonations.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  )

  const recordsReady =
    !loading &&
    !error &&
    selectedYear !== null &&
    loadedYear === selectedYear


  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link
            to="/"
            className="icon-button"
            aria-label="Back"
          >
            <ArrowLeft size={21} />
          </Link>

          <HandCoins size={27} />

          <div>

            <h2>Donations</h2>

            <p>Manage committee contributions</p>

          </div>

        </div>

        {isYearActive && (

          <Link
            to="/donations/add"
            className="btn btn-gold"
          >

            <Plus size={18} />

            Add Donation

          </Link>

        )}

      </div>


      {/* Total Donations */}

      <div className="finance-summary donation-summary">

        <div className="finance-summary-heading">

          <p>Total Donations</p>

          <select
            aria-label="Festival year"
            className="finance-year"
            value={selectedYear ?? ''}
            disabled={
              yearsLoading ||
              !years.length ||
              deletingId !== null
            }
            onChange={event =>
              changeYear(event.target.value)
            }
          >

            {!years.length && (
              <option value="">No years</option>
            )}

            {years.map(item => (

              <option key={item.year} value={item.year}>

                {item.year}

              </option>

            ))}

          </select>

        </div>

        <h1>

          {recordsReady
            ? formatCurrency(totalDonations)
            : '—'}

        </h1>

        <p>

          {recordsReady
            ? `${donations.length} contributions received`
            : 'Committee contributions'}

        </p>

      </div>


      {/* Search and Filter */}

      <div className="finance-toolbar">

        <div className="finance-search">

          <Search size={19} />

          <input
            aria-label="Search donations"
            placeholder="Search donations..."
            value={search}
            onChange={event => {

              setSearch(event.target.value)

              setPage(1)

            }}
          />

        </div>

        <select
          aria-label="Filter payment method"
          className="finance-filter"
          value={filter}
          onChange={event => {

            setFilter(event.target.value)

            setPage(1)

          }}
        >

          <option value="ALL">All Donations</option>

          <option value="CASH">Cash</option>

          <option value="UPI">UPI</option>

          <option value="BANK">Bank</option>

        </select>

      </div>


      {/* Loading and Error States */}

      {yearError ? (

        <div className="card empty-state">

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

          No festival year available.

        </div>

      ) : error ? (

        <div className="card empty-state">

          <p>{error}</p>

          <button
            className="btn btn-primary"
            onClick={() => setReload(value => value + 1)}
          >

            <RefreshCw size={17} />

            Try Again

          </button>

        </div>

      ) : loading || loadedYear !== selectedYear ? (

        <LoadingScreen
          fullScreen={false}
          message="Loading donations..."
        />

      ) : visibleDonations.length === 0 ? (

        <div className="card empty-state">

          <HandCoins size={42} />

          <h3>No donations found</h3>

          <p>Donation records will appear here.</p>

        </div>

      ) : (

        <>

          {/* Donation Records */}

          <div className="finance-list">

            {visibleDonations.map(donation => (

              <div
                className="card donation-record"
                key={donation.id}
              >

                <div className="donation-row">

                  <div className="donor-avatar">

                    {donation.donorName
                      ?.charAt(0)
                      ?.toUpperCase() || 'D'}

                  </div>

                  <div className="donor-info">

                    <h3>{donation.donorName}</h3>

                    <p>

                      {formatDate(donation.donationDate)}

                    </p>

                  </div>

                  <strong className="amount amount-donation">

                    {formatCurrency(donation.amount)}

                  </strong>

                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Details for ${donation.donorName}`}
                    aria-expanded={expandedId === donation.id}
                    onClick={() =>
                      setExpandedId(
                        expandedId === donation.id
                          ? null
                          : donation.id
                      )
                    }
                  >

                    <MoreVertical size={20} />

                  </button>

                </div>


                {/* Expanded Donation Details */}

                {expandedId === donation.id && (

                  <div className="record-details">

                    <p>

                      <strong>Purpose: </strong>

                      {donation.purpose || 'General Donation'}

                    </p>

                    <p>

                      <strong>Received by: </strong>

                      {donation.receivedBy || '—'}

                    </p>

                    <p>

                      <strong>Payment method: </strong>

                      {donation.paymentMethod || '—'}

                    </p>

                    <p>

                      <strong>Phone: </strong>

                      {donation.phoneNumber || '—'}

                    </p>

                    <p>

                      <strong>Remarks: </strong>

                      {donation.remarks || '—'}

                    </p>


                    {/* Administrator Delete Option */}

                    {canCorrect && isYearActive && (

                      <button
                        type="button"
                        className="btn btn-danger btn-block"
                        disabled={deletingId !== null}
                        onClick={() =>
                          handleDeleteDonation(donation)
                        }
                        style={{ marginTop: '10px' }}
                      >

                        {deletingId === donation.id ? (

                          <>

                            <LoaderCircle
                              size={18}
                              className="finance-spin"
                            />

                            Deleting...

                          </>

                        ) : (

                          <>

                            <Trash2 size={18} />

                            Delete Donation

                          </>

                        )}

                      </button>

                    )}

                  </div>

                )}

              </div>

            ))}

          </div>


          {/* Pagination */}

          <div className="finance-pagination">

            <button
              className="btn btn-outline"
              disabled={currentPage === 1}
              onClick={() => setPage(currentPage - 1)}
              aria-label="Previous page"
            >

              <ChevronLeft size={18} />

            </button>

            <span>

              Page {currentPage} of {totalPages}

            </span>

            <button
              className="btn btn-outline"
              disabled={currentPage === totalPages}
              onClick={() => setPage(currentPage + 1)}
              aria-label="Next page"
            >

              <ChevronRight size={18} />

            </button>

          </div>

        </>

      )}

    </div>

  )

}