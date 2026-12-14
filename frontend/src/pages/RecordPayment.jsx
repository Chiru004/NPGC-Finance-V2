import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import {
  ArrowLeft,
  Wallet,
  Save,
  LoaderCircle,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useAuth } from '../context/AuthContext'
import { useYear } from '../context/YearContext'

import {
  formatCurrency,
  getTodayDate,
  calculatePaymentPercentage,
} from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'

export default function RecordPayment() {

  const { id } = useParams()
  const navigate = useNavigate()

  const { user } = useAuth()

  const {
    selectedYear,
    isYearActive,
  } = useYear()

  const [details, setDetails] = useState(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({
    amount: '',
    paymentDate: getTodayDate(),
    paymentMethod: '',
    paidBy: user?.fullName || user?.username || '',
    remarks: '',
  })

  useEffect(() => {

    const controller = new AbortController()

    setLoading(true)
    setDetails(null)
    setError('')

    api.get(`/expenses/${id}`, {
      signal: controller.signal,
    })

      .then(response => {
        if (!controller.signal.aborted) {
          setDetails(response.data)
        }
      })

      .catch(() => {
        if (!controller.signal.aborted) {
          setError('Unable to load expense details.')
        }
      })

      .finally(() => {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      })

    return () => controller.abort()

  }, [id])

  const total = Number(details?.totalAmount || 0)

  const paid = Number(details?.totalPaid || 0)

  const outstanding = Number(details?.outstanding || 0)

  const payment = Number(form.amount || 0)

  const remainingPaise = Math.round(outstanding * 100)

  const paymentPaise = Math.round(payment * 100)

  const projectedOutstanding =
    (remainingPaise - paymentPaise) / 100

  const percentage =
    calculatePaymentPercentage(paid, total)

  const paymentType =
    paymentPaise === remainingPaise && paymentPaise > 0
      ? 'FINAL'
      : paid === 0
        ? 'ADVANCE'
        : 'PARTIAL'

  const expenseYear =
    Number(details?.expense?.festivalYear?.year)

  const canPay =
    isYearActive &&
    expenseYear === Number(selectedYear) &&
    outstanding > 0

  const updateField = event => {

    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value,
    }))

    setError('')

  }

  const handleSubmit = async event => {

    event.preventDefault()

    if (saving) return

    if (!canPay) {
      setError('Payments are unavailable for this expense.')
      return
    }

    if (
      !Number.isFinite(payment) ||
      paymentPaise <= 0 ||
      paymentPaise > remainingPaise
    ) {
      setError('Enter a valid amount within the outstanding balance.')
      return
    }

    setSaving(true)
    setError('')

    try {

      await api.post(`/expenses/${id}/payments`, {

        ...form,

        amount: form.amount,

        paymentType,

      })

      toast.success('Payment recorded successfully')

      navigate('/expenses', {
        replace: true,
      })

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Unable to confirm payment. Check payment history before retrying.'
      )

    } finally {

      setSaving(false)

    }

  }

  if (loading) {
    return (
      <LoadingScreen
        fullScreen={false}
        message="Loading expense..."
      />
    )
  }

  if (!details) {
    return (
      <div className="card empty-state">
        <p>{error}</p>
        <Link to="/expenses" className="btn btn-primary">
          Back to Expenses
        </Link>
      </div>
    )
  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/expenses" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <Wallet size={26} />

          <div>
            <h2>Record Payment</h2>
            <p>{details.expense.expenseName}</p>
          </div>

        </div>

      </div>

      <div className="card expense-record">

        <h3>{details.expense.expenseName}</h3>

        <div className="expense-amount-grid">

          <div>
            <p>Total Cost</p>
            <strong className="amount">
              {formatCurrency(total)}
            </strong>
          </div>

          <div>
            <p>Already Paid</p>
            <strong className="amount amount-donation">
              {formatCurrency(paid)}
            </strong>
          </div>

          <div>
            <p>Outstanding</p>
            <strong className="amount amount-outstanding">
              {formatCurrency(outstanding)}
            </strong>
          </div>

        </div>

        <div
          className="progress-track"
          role="progressbar"
          aria-label="Payment progress"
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

          <span>{percentage.toFixed(1)}% Paid</span>

          <span>{(100 - percentage).toFixed(1)}% Remaining</span>

        </div>

      </div>

      <form
        className="card finance-form"
        onSubmit={handleSubmit}
      >

        <h3>Payment Details</h3>

        {!canPay && (
          <div className="finance-notice">
            This expense is settled or is not part of the selected active year.
          </div>
        )}

        {error && (
          <div className="finance-error" role="alert">
            {error}
          </div>
        )}

        <fieldset disabled={saving || !canPay}>

          <div className="form-group">

            <label className="form-label" htmlFor="amount">
              Payment Amount (₹) *
            </label>

            <input
              id="amount"
              name="amount"
              className="form-input"
              type="number"
              min="0.01"
              max={outstanding}
              step="0.01"
              value={form.amount}
              onChange={updateField}
              placeholder="Enter payment amount"
              required
            />

          </div>

          <button
            type="button"
            className="btn btn-outline btn-block"
            onClick={() =>
              setForm(previous => ({
                ...previous,
                amount: outstanding.toFixed(2),
              }))
            }
            style={{ marginBottom: '18px' }}
          >
            Pay Full Outstanding Amount
          </button>

          <div className="form-group">

            <label className="form-label" htmlFor="paymentDate">
              Payment Date *
            </label>

            <input
              id="paymentDate"
              name="paymentDate"
              className="form-input"
              type="date"
              value={form.paymentDate}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="paymentMethod">
              Payment Method *
            </label>

            <select
              id="paymentMethod"
              name="paymentMethod"
              className="form-select"
              value={form.paymentMethod}
              onChange={updateField}
              required
            >
              <option value="">Select payment method</option>
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
            </select>

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="paidBy">
              Paid By *
            </label>

            <input
              id="paidBy"
              name="paidBy"
              className="form-input"
              value={form.paidBy}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="remarks">
              Payment Notes
            </label>

            <textarea
              id="remarks"
              name="remarks"
              className="form-textarea"
              value={form.remarks}
              onChange={updateField}
              placeholder="Additional payment information..."
            />

          </div>

        </fieldset>

        <div className="finance-notice">

          <p>
            Payment Type: <strong>{paymentType}</strong>
          </p>

          <p style={{ marginTop: '8px' }}>
            Remaining Outstanding After Payment
          </p>

          <h2 className="amount amount-outstanding">
            {projectedOutstanding >= 0
              ? formatCurrency(projectedOutstanding)
              : 'Invalid amount'}
          </h2>

        </div>

        <div className="form-actions">

          <Link to="/expenses" className="btn btn-outline">
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving || !canPay}
          >
            {saving
              ? <LoaderCircle size={19} className="finance-spin" />
              : <Save size={19} />
            }

            {saving ? 'Saving...' : 'Save Payment'}

          </button>

        </div>

      </form>

    </div>

  )

}