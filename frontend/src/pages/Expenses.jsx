import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'

import {
  Wallet,
  Plus,
  Search,
  ArrowLeft,
  History,
  CircleCheck,
  RefreshCw,
} from 'lucide-react'

import { useYear } from '../context/YearContext'

import api from '../services/api'

import {
  formatCurrency,
  formatDate,
  formatPaymentStatus,
  calculatePaymentPercentage,
} from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'

export default function Expenses() {

  const {
    years,
    selectedYear,
    changeYear,
    isYearActive,
    loading: yearsLoading,
    yearError,
    refreshYears,
  } = useYear()

  const [searchParams, setSearchParams] = useSearchParams()

  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState(null)
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const filter = searchParams.get('status') || 'all'

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    const loadExpenses = async () => {

      setLoading(true)
      setError('')
      setExpenses([])
      setSummary(null)

      try {

        const [listResponse, summaryResponse] =
          await Promise.all([

            api.get('/expenses', {
              params: { year: selectedYear },
              signal: controller.signal,
            }),

            api.get('/expenses/summary', {
              params: { year: selectedYear },
              signal: controller.signal,
            }),

          ])

        const list = listResponse.data

        const details = []

        // Retrieve expense details in small batches

        for (let index = 0; index < list.length; index += 5) {

          const batch = list.slice(index, index + 5)

          const responses = await Promise.all(

            batch.map(expense =>

              api.get(`/expenses/${expense.id}`, {
                signal: controller.signal,
              })

            )

          )

          details.push(
            ...responses.map(response => response.data)
          )

        }

        if (!controller.signal.aborted) {

          setExpenses(details)

          setSummary(summaryResponse.data)

        }

      } catch {

        if (!controller.signal.aborted) {
          setError('Unable to load expenses.')
        }

      } finally {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      }

    }

    loadExpenses()

    return () => controller.abort()

  }, [selectedYear, reload])

  const filteredExpenses = expenses.filter(item => {

    const expense = item.expense

    const keyword = search.trim().toLowerCase()

    const matchesSearch = [
      expense.expenseName,
      expense.vendorName,
      expense.category,
    ].some(value =>
      String(value || '').toLowerCase().includes(keyword)
    )

    const matchesFilter =
      filter === 'all' ||
      (filter === 'outstanding' && Number(item.outstanding) > 0) ||
      (filter === 'paid' && item.status === 'FULLY_PAID') ||
      (filter === 'unpaid' && item.status === 'UNPAID') ||
      (filter === 'partial' && item.status === 'PARTIALLY_PAID')

    return matchesSearch && matchesFilter

  })

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/" className="icon-button" aria-label="Back">
            <ArrowLeft size={21} />
          </Link>

          <Wallet size={27} />

          <div>
            <h2>Expenses</h2>
            <p>Manage committee expenses</p>
          </div>

        </div>

        {isYearActive && (

          <Link to="/expenses/add" className="btn btn-gold">
            <Plus size={18} />
            Add Expense
          </Link>

        )}

      </div>

      <div className="finance-summary expense-summary">

        <div className="finance-summary-heading">

          <p>Total Expenses</p>

          <select
            aria-label="Festival year"
            className="finance-year"
            value={selectedYear ?? ''}
            disabled={yearsLoading || !years.length}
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
          {formatCurrency(summary?.totalExpenses)}
        </h1>

        <div className="expense-summary-grid">

          <div>
            <p>Total Paid</p>
            <h3>{formatCurrency(summary?.totalPaid)}</h3>
          </div>

          <div>
            <p>Outstanding</p>
            <h3>{formatCurrency(summary?.outstanding)}</h3>
          </div>

        </div>

      </div>

      <div className="finance-toolbar">

        <div className="finance-search">

          <Search size={19} />

          <input
            aria-label="Search expenses"
            placeholder="Search expenses..."
            value={search}
            onChange={event =>
              setSearch(event.target.value)
            }
          />

        </div>

        <select
          className="finance-filter"
          aria-label="Filter expenses"
          value={filter}
          onChange={event =>
            setSearchParams(
              { status: event.target.value },
              { replace: true }
            )
          }
        >
          <option value="all">All Expenses</option>
          <option value="outstanding">Outstanding</option>
          <option value="paid">Fully Paid</option>
          <option value="partial">Partially Paid</option>
          <option value="unpaid">Unpaid</option>
        </select>

      </div>

      {yearError ? (

        <div className="card empty-state">
          <p>{yearError}</p>
          <button className="btn btn-primary" onClick={refreshYears}>
            Try Again
          </button>
        </div>

      ) : yearsLoading ? (

        <LoadingScreen fullScreen={false} />

      ) : !selectedYear ? (

        <div className="card empty-state">
          No festival year available.
        </div>

      ) : loading ? (

        <LoadingScreen
          fullScreen={false}
          message="Loading expenses..."
        />

      ) : error ? (

        <div className="card empty-state">

          <p>{error}</p>

          <button
            className="btn btn-primary"
            onClick={() => setReload(value => value + 1)}
          >
            <RefreshCw size={18} />
            Try Again
          </button>

        </div>

      ) : filteredExpenses.length === 0 ? (

        <div className="card empty-state">
          <Wallet size={40} />
          <h3>No expenses found</h3>
        </div>

      ) : (

        <div className="expense-list">

          {filteredExpenses.map(item => {

            const expense = item.expense

            const percentage =
              calculatePaymentPercentage(
                item.totalPaid,
                item.totalAmount
              )

            const settled =
              item.status === 'FULLY_PAID'

            const statusClass = settled
              ? 'status-paid'
              : item.status === 'PARTIALLY_PAID'
                ? 'status-partial'
                : 'status-unpaid'

            return (

              <article
                className="card expense-record"
                key={expense.id}
              >

                <div className="expense-record-heading">

                  <div>

                    <h3>{expense.expenseName}</h3>

                    <p>
                      {expense.vendorName || expense.category}
                    </p>

                    <p>
                      {formatDate(expense.expenseDate)}
                    </p>

                  </div>

                  <span className={`status-label ${statusClass}`}>
                    {formatPaymentStatus(item.status)}
                  </span>

                </div>

                <div className="expense-amount-grid">

                  <div>
                    <p>Total Cost</p>
                    <strong className="amount">
                      {formatCurrency(item.totalAmount)}
                    </strong>
                  </div>

                  <div>
                    <p>Paid</p>
                    <strong className="amount amount-donation">
                      {formatCurrency(item.totalPaid)}
                    </strong>
                  </div>

                  <div>
                    <p>Outstanding</p>
                    <strong className="amount amount-outstanding">
                      {formatCurrency(item.outstanding)}
                    </strong>
                  </div>

                </div>

                <div
                  className="progress-track"
                  role="progressbar"
                  aria-label="Expense payment progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(percentage)}
                >

                  <div
                    className="progress-fill"
                    style={{ width: `${percentage}%` }}
                  />

                </div>

                <div className="expense-progress-label">

                  <span>
                    {Number(percentage.toFixed(1))}% Paid
                  </span>

                  <span>
                    {Number((100 - percentage).toFixed(1))}% Remaining
                  </span>

                </div>

                {Number(item.allocatedDonations) > 0 && (

                  <div className="finance-notice">

                    Allocated donations: {
                      formatCurrency(item.allocatedDonations)
                    }

                  </div>

                )}

                <div className="expense-record-actions">

                  {settled ? (

                    <button
                      className="btn btn-outline"
                      disabled
                    >
                      <CircleCheck size={17} />
                      Fully Settled
                    </button>

                  ) : isYearActive ? (

                    <Link
                      className="btn btn-primary"
                      to={`/expenses/${expense.id}/payment`}
                    >
                      Record Payment
                    </Link>

                  ) : (

                    <button className="btn btn-outline" disabled>
                      Read Only
                    </button>

                  )}

                  <Link
                    className="btn btn-outline"
                    to={`/expenses/${expense.id}/history`}
                  >
                    <History size={17} />
                    History
                  </Link>

                </div>

              </article>

            )

          })}

        </div>

      )}

    </div>

  )

}