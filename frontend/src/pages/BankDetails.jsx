import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Landmark, Copy, Pencil, Save, X
} from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../services/api'
import { useYear } from '../context/YearContext'
import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/committee.css'

const emptyForm = {
  accountHolderName: '',
  bankName: '',
  accountNumber: '',
  ifscCode: '',
  branchName: '',
  upiId: '',
}

const fields = [
  ['accountHolderName', 'Account Holder Name'],
  ['bankName', 'Bank Name'],
  ['accountNumber', 'Account Number'],
  ['ifscCode', 'IFSC Code'],
  ['branchName', 'Branch Name'],
  ['upiId', 'UPI ID'],
]

export default function BankDetails() {

  const { selectedYear } = useYear()

  return (
    <BankDetailsContent key={selectedYear} />
  )
}

function BankDetailsContent() {

  const {
    selectedYear,
    years,
    changeYear,
    isYearActive,
    loading: yearsLoading,
  } = useYear()

  const [details, setDetails] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setLoading(true)
    setError('')

    api.get('/bank', {
      params: { year: selectedYear },
      signal: controller.signal,
    })
      .then(response => {

        if (!controller.signal.aborted) {
          setDetails(response.data)
        }

      })
      .catch(err => {

        if (controller.signal.aborted) return

        if (err.response?.status === 404) {
          setDetails(null)
        } else {
          setError('Unable to retrieve bank details.')
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => controller.abort()

  }, [selectedYear, reload])

  const startEditing = () => {

    const values = Object.fromEntries(
      fields.map(([key]) => [
        key,
        details?.[key] || '',
      ])
    )

    setForm(values)
    setEditing(true)
    setError('')
  }

  const copyValue = async value => {

    if (!value) return

    try {
      await navigator.clipboard.writeText(value)
      toast.success('Copied successfully')
    } catch {
      toast.error('Unable to copy. Please copy manually.')
    }
  }

  const saveDetails = async event => {

    event.preventDefault()

    if (saving || !isYearActive) return

    if (!window.confirm(
      `Save bank details for ${selectedYear}? Verify the account number and IFSC before continuing.`
    )) return

    setSaving(true)
    setError('')

    try {

      await api.put('/bank', {
        ...form,
        year: selectedYear,
        ifscCode: form.ifscCode.trim().toUpperCase(),
      })

      setEditing(false)
      setReload(value => value + 1)

      toast.success('Bank details saved')

    } catch (err) {

      setError(
        err.response?.data?.message ||
        'Unable to confirm bank details update.'
      )

    } finally {
      setSaving(false)
    }
  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <Landmark size={26} />

          <div>
            <h2>Bank Details</h2>
            <p>Committee bank account</p>
          </div>

        </div>

        <select
          className="finance-year"
          aria-label="Festival year"
          value={selectedYear ?? ''}
          disabled={editing || saving || yearsLoading}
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

      {yearsLoading || (selectedYear && loading) ? (

        <LoadingScreen fullScreen={false} />

      ) : !selectedYear ? (

        <div className="card empty-state">
          Select a festival year first.
        </div>

      ) : editing ? (

        <form
          className="card finance-form"
          onSubmit={saveDetails}
        >

          <h3>Update Bank Details</h3>

          {error && (
            <div className="finance-error">{error}</div>
          )}

          <fieldset disabled={saving || !isYearActive}>

            {fields.map(([key, label]) => (

              <div className="form-group" key={key}>

                <label className="form-label" htmlFor={key}>
                  {label}
                </label>

                <input
                  id={key}
                  className="form-input"
                  value={form[key]}
                  required={key !== 'upiId'}
                  inputMode={
                    key === 'accountNumber'
                      ? 'numeric'
                      : 'text'
                  }
                  pattern={
                    key === 'accountNumber'
                      ? '[0-9]{6,30}'
                      : key === 'ifscCode'
                        ? '[A-Za-z]{4}0[A-Za-z0-9]{6}'
                        : undefined
                  }
                  onChange={e =>
                    setForm(previous => ({
                      ...previous,
                      [key]: e.target.value,
                    }))
                  }
                />

              </div>

            ))}

          </fieldset>

          <div className="finance-notice">
            Verify all bank details before saving.
            Incorrect account details could misdirect donations.
          </div>

          <div className="form-actions">

            <button
              type="button"
              className="btn btn-outline"
              disabled={saving}
              onClick={() => {
                setEditing(false)
                setError('')
              }}
            >
              <X size={18} /> Cancel
            </button>

            <button
              className="btn btn-primary"
              disabled={saving || !isYearActive}
              type="submit"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Details'}
            </button>

          </div>

        </form>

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

      ) : (

        <div className="card bank-card">

          <div className="bank-symbol">
            <Landmark size={38} />
          </div>

          <h2>{details?.bankName || 'Bank Details Not Added'}</h2>

          <p className="page-subtitle">
            Festival Year {selectedYear}
          </p>

          {details && fields.map(([key, label]) => (

            <div className="bank-detail-row" key={key}>

              <div>
                <p>{label}</p>
                <strong>{details[key] || '—'}</strong>
              </div>

              {details[key] && (
                <button
                  className="icon-button"
                  aria-label={`Copy ${label}`}
                  onClick={() => copyValue(details[key])}
                >
                  <Copy size={18} />
                </button>
              )}

            </div>

          ))}

          {isYearActive && (

            <button
              className="btn btn-primary btn-block"
              onClick={startEditing}
            >
              <Pencil size={18} />
              {details ? 'Update Bank Details' : 'Add Bank Details'}
            </button>

          )}

          <Link to="/qr" className="btn btn-gold btn-block">
            View UPI QR Code
          </Link>

        </div>

      )}

    </div>

  )
}