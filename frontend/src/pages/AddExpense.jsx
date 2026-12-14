import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import {
  ArrowLeft,
  Wallet,
  Save,
  LoaderCircle,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useYear } from '../context/YearContext'

import {
  formatCurrency,
  getTodayDate,
} from '../utils/formatters'

import '../styles/finance.css'

export default function AddExpense() {

  const navigate = useNavigate()

  const {
    selectedYear,
    isYearActive,
    loading: yearsLoading,
  } = useYear()

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const [form, setForm] = useState({

    expenseName: '',
    vendorName: '',
    category: '',
    totalAmount: '',
    expenseDate: getTodayDate(),
    remarks: '',

  })

  const categories = [

    'Ganesh Idol',
    'Decoration',
    'Sound System',
    'Lighting',
    'Tent and Stage',
    'Annadanam',
    'Pooja Materials',
    'Transportation',
    'Printing and Flex',
    'Electricity',
    'Labour',
    'Entertainment',
    'Other',

  ]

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
      !form.expenseName.trim() ||
      !Number.isFinite(Number(form.totalAmount)) ||
      Number(form.totalAmount) <= 0
    ) {

      setError('Enter a valid expense name and amount.')

      return

    }

    setSaving(true)
    setError('')

    try {

      await api.post('/expenses', {

        ...form,

        year: selectedYear,

        expenseName: form.expenseName.trim(),

        totalAmount: form.totalAmount,

      })

      toast.success('Expense created successfully')

      navigate('/expenses', {
        replace: true,
      })

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Unable to confirm the expense. Check the expense list before retrying.'
      )

    } finally {

      setSaving(false)

    }

  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/expenses" className="icon-button" aria-label="Back">
            <ArrowLeft size={21} />
          </Link>

          <Wallet size={27} />

          <div>
            <h2>Add Expense</h2>
            <p>Festival Year {selectedYear || '—'}</p>
          </div>

        </div>

      </div>

      <div className="finance-summary expense-summary">

        <p>Total Expense Amount</p>

        <h1>
          {formatCurrency(Number(form.totalAmount || 0))}
        </h1>

        <p>Payment can be recorded after creating the expense.</p>

      </div>

      <form
        className="card finance-form"
        onSubmit={handleSubmit}
      >

        <h3>Expense Details</h3>

        {error && (

          <div className="finance-error" role="alert">
            {error}
          </div>

        )}

        <fieldset disabled={saving || yearsLoading || !isYearActive}>

          <div className="form-group">

            <label className="form-label" htmlFor="expenseName">
              Expense Name *
            </label>

            <input
              id="expenseName"
              name="expenseName"
              className="form-input"
              placeholder="Example: Ganesh Idol"
              value={form.expenseName}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="vendorName">
              Vendor Name *
            </label>

            <input
              id="vendorName"
              name="vendorName"
              className="form-input"
              placeholder="Enter vendor or supplier"
              value={form.vendorName}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="category">
              Category *
            </label>

            <select
              id="category"
              name="category"
              className="form-select"
              value={form.category}
              onChange={updateField}
              required
            >

              <option value="">Select category</option>

              {categories.map(category => (

                <option key={category} value={category}>
                  {category}
                </option>

              ))}

            </select>

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="totalAmount">
              Total Expense Amount (₹) *
            </label>

            <input
              id="totalAmount"
              name="totalAmount"
              type="number"
              min="0.01"
              step="0.01"
              className="form-input"
              placeholder="Enter total expense"
              value={form.totalAmount}
              onChange={updateField}
              required
            />

          </div>

          <div className="form-group">

            <label className="form-label" htmlFor="expenseDate">
              Expense Date *
            </label>

            <input
              id="expenseDate"
              name="expenseDate"
              type="date"
              className="form-input"
              value={form.expenseDate}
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
              placeholder="Additional expense details..."
              value={form.remarks}
              onChange={updateField}
            />

          </div>

        </fieldset>

        <div className="finance-notice">

          This expense will initially be outstanding.
          Advance, partial or final payments can be recorded separately.

        </div>

        <div className="form-actions">

          <Link to="/expenses" className="btn btn-outline">
            Cancel
          </Link>

          <button
            type="submit"
            className="btn btn-gold"
            disabled={saving || yearsLoading || !isYearActive}
          >

            {saving
              ? <LoaderCircle size={19} className="finance-spin" />
              : <Save size={19} />
            }

            {saving ? 'Saving...' : 'Save Expense'}

          </button>

        </div>

      </form>

    </div>

  )

}