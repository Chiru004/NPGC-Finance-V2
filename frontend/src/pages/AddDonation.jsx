import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  ArrowLeft,
  HandCoins,
  Save,
  LoaderCircle,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useAuth } from '../context/AuthContext'
import { useYear } from '../context/YearContext'

import {
  getTodayDate,
  formatCurrency,
} from '../utils/formatters'

import '../styles/finance.css'

export default function AddDonation() {

  const navigate = useNavigate()

  const { user } = useAuth()

  const {
    selectedYear,
    isYearActive,
    loading: yearsLoading,
  } = useYear()

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [expenses, setExpenses] = useState([])

  const [expensesLoading, setExpensesLoading] =
    useState(true)

  const [expensesError, setExpensesError] =
    useState(false)

  const [form, setForm] = useState({

    donorName: '',
    phoneNumber: '',
    amount: '',
    paymentMethod: 'CASH',
    purpose: '',
    receivedBy: user?.fullName || user?.username || '',
    donationDate: getTodayDate(),
    remarks: '',
    expenseId: '',

  })

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setExpenses([])
    setExpensesLoading(true)
    setExpensesError(false)

    setForm(previous => ({
      ...previous,
      expenseId: '',
    }))

    api.get('/expenses', {
      params: { year: selectedYear },
      signal: controller.signal,
    })

      .then(response => {
        if (!controller.signal.aborted) {
          setExpenses(response.data)
        }
      })

      .catch(() => {
        if (!controller.signal.aborted) {
          setExpensesError(true)
        }
      })

      .finally(() => {
        if (!controller.signal.aborted) {
          setExpensesLoading(false)
        }
      })

    return () => controller.abort()

  }, [selectedYear])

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

    if (!selectedYear || !isYearActive) {
      setError('Please select an active festival year.')
      return
    }

    if (
      !form.donorName.trim() ||
      !Number.isFinite(Number(form.amount)) ||
      Number(form.amount) <= 0
    ) {
      setError('Enter a valid donor name and amount.')
      return
    }

    setSaving(true)
    setError('')

    try {

      await api.post('/donations', {

        ...form,

        year: selectedYear,

        donorName: form.donorName.trim(),

        amount: form.amount,

        purpose:
          form.purpose.trim() || 'General Donation',

        expenseId:
          form.expenseId
            ? Number(form.expenseId)
            : null,

      })

      toast.success('Donation recorded successfully')

      navigate('/donations', {
        replace: true,
      })

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Unable to confirm the donation. Check the donation list before retrying.'
      )

    } finally {

      setSaving(false)

    }

  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/donations" className="icon-button" aria-label="Back">
            <ArrowLeft size={21} />
          </Link>

          <HandCoins size={27} />

          <div>
            <h2>Add Donation</h2>
            <p>Festival Year {selectedYear || '—'}</p>
          </div>

        </div>

      </div>

      <div className="finance-summary donation-summary">

        <p>Donation Amount</p>

        <h1>
          {formatCurrency(Number(form.amount || 0))}
        </h1>

        <p>This amount will increase the current balance.</p>

      </div>

      <form
        className="card finance-form"
        onSubmit={handleSubmit}
      >

        <h3>Donation Details</h3>

        {error && (
          <div className="finance-error" role="alert">
            {error}
          </div>
        )}

        <fieldset disabled={saving || yearsLoading || !isYearActive}>

          <div className="form-group">

            <label className="form-label" htmlFor="donorName">
              Donor Name *
            </label>

            <input
              id="donorName"
              name="donorName"
              className="form-input"
              placeholder="Enter donor name"
              value={form.donorName}
              onChange={updateField}
              maxLength={255}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="amount">
              Amount (₹) *
            </label>

            <input
              id="amount"
              name="amount"
              type="number"
              min="0.01"
              step="0.01"
              className="form-input"
              placeholder="Enter donation amount"
              value={form.amount}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-grid">

            <div className="form-group">

              <label className="form-label" htmlFor="phoneNumber">
                Phone Number
              </label>

              <input
                id="phoneNumber"
                name="phoneNumber"
                type="tel"
                className="form-input"
                placeholder="Optional"
                value={form.phoneNumber}
                onChange={updateField}
              />

            </div>

            <div className="form-group">

              <label className="form-label" htmlFor="donationDate">
                Donation Date *
              </label>

              <input
                id="donationDate"
                name="donationDate"
                type="date"
                className="form-input"
                value={form.donationDate}
                onChange={updateField}
                required
              />

            </div>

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
            >
              <option value="CASH">Cash</option>
              <option value="UPI">UPI</option>
              <option value="BANK">Bank Transfer</option>
            </select>

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="expenseId">
              Allocate to Expense (Optional)
            </label>

            <select
              id="expenseId"
              name="expenseId"
              className="form-select"
              value={form.expenseId}
              onChange={updateField}
              disabled={expensesLoading || expensesError}
            >

              <option value="">
                General Committee Donation
              </option>

              {expenses.map(expense => (

                <option key={expense.id} value={expense.id}>
                  {expense.expenseName}
                </option>

              ))}

            </select>

            {expensesError && (
              <p className="form-error">
                Expense allocation is unavailable. General donations can still be recorded.
              </p>
            )}

          </div>

          {!form.expenseId && (

            <div className="form-group">

              <label className="form-label" htmlFor="purpose">
                Purpose
              </label>

              <input
                id="purpose"
                name="purpose"
                className="form-input"
                placeholder="General Donation"
                value={form.purpose}
                onChange={updateField}
              />

            </div>

          )}

          <div className="form-group">

            <label className="form-label" htmlFor="receivedBy">
              Received By *
            </label>

            <input
              id="receivedBy"
              name="receivedBy"
              className="form-input"
              value={form.receivedBy}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="remarks">
              Remarks
            </label>

            <textarea
              id="remarks"
              name="remarks"
              className="form-textarea"
              placeholder="Additional notes..."
              value={form.remarks}
              onChange={updateField}
            />

          </div>

        </fieldset>

        <div className="finance-notice">
          Saving will update the committee balance and create an activity record. The backend will also attempt to send the configured email notification.
        </div>

        <div className="form-actions">

          <Link to="/donations" className="btn btn-outline">
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-primary"
            disabled={saving || yearsLoading || !isYearActive}
          >

            {saving
              ? <LoaderCircle size={19} className="finance-spin" />
              : <Save size={19} />
            }

            {saving ? 'Saving...' : 'Save Donation'}

          </button>

        </div>

      </form>

    </div>

  )

}