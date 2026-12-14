import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  ArrowLeft,
  FileText,
  FileSpreadsheet,
  Download,
  Mail,
  HandCoins,
  Wallet,
  History,
  CircleAlert,
  Files,
  LoaderCircle,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useYear } from '../context/YearContext'

import { formatCurrency } from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/reports.css'

const reportTypes = [

  {
    value: 'ANNUAL',
    label: 'Annual Financial Report',
    description: 'Complete festival year financial statement',
    icon: FileText,
  },

  {
    value: 'DONATIONS',
    label: 'Donations Report',
    description: 'All committee contributions',
    icon: HandCoins,
  },

  {
    value: 'EXPENSES',
    label: 'Expenses Report',
    description: 'Expense amounts and settlement status',
    icon: Wallet,
  },

  {
    value: 'PAYMENTS',
    label: 'Payment History Report',
    description: 'Advance, partial and final payments',
    icon: History,
  },

  {
    value: 'OUTSTANDING',
    label: 'Outstanding Report',
    description: 'Pending expense payments',
    icon: CircleAlert,
  },

  {
    value: 'AUDIT',
    label: 'Activity History Report',
    description: 'Committee financial activity records',
    icon: History,
  },

]

const formats = [

  { value: 'PDF', label: 'PDF', icon: FileText },

  { value: 'EXCEL', label: 'Excel', icon: FileSpreadsheet },

  { value: 'BOTH', label: 'Both', icon: Files },

]

export default function Reports() {

  const {
    years,
    selectedYear,
    changeYear,
    loading: yearsLoading,
    yearError,
    refreshYears,
  } = useYear()

  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [summaryError, setSummaryError] = useState('')

  const [reportType, setReportType] = useState('ANNUAL')
  const [format, setFormat] = useState('BOTH')

  const [downloading, setDownloading] = useState(false)
  const [sending, setSending] = useState(false)

  const [emailConfirm, setEmailConfirm] = useState(false)
  const [cooldownUntil, setCooldownUntil] = useState(0)
  const [now, setNow] = useState(Date.now())

  const busy = downloading || sending

  const cooldown = Math.max(
    0,
    Math.ceil((cooldownUntil - now) / 1000)
  )

  useEffect(() => {

    if (!cooldownUntil) return

    const timer = setInterval(() => {
      setNow(Date.now())
    }, 1000)

    return () => clearInterval(timer)

  }, [cooldownUntil])

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setSummary(null)
    setSummaryError('')
    setLoading(true)

    api.get('/dashboard', {

      params: { year: selectedYear },

      signal: controller.signal,

    })

      .then(response => {

        if (!controller.signal.aborted) {
          setSummary(response.data)
        }

      })

      .catch(() => {

        if (!controller.signal.aborted) {
          setSummaryError('Unable to load financial summary.')
        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => controller.abort()

  }, [selectedYear])

  const selectedReport = reportTypes.find(
    item => item.value === reportType
  )

  const handleDownload = async () => {

    if (!selectedYear || busy) return

    setDownloading(true)

    try {

      const response = await api.get('/reports/download', {

        params: {
          year: selectedYear,
          type: reportType,
          format,
        },

        responseType: 'blob',

      })

      const extension =
        format === 'PDF'
          ? 'pdf'
          : format === 'EXCEL'
            ? 'xlsx'
            : 'zip'

      const filename =
        `NPGC_${reportType}_Report_${selectedYear}.${extension}`

      const url = URL.createObjectURL(response.data)

      const anchor = document.createElement('a')

      anchor.href = url
      anchor.download = filename

      document.body.appendChild(anchor)

      anchor.click()
      anchor.remove()

      setTimeout(() => URL.revokeObjectURL(url), 1000)

      toast.success('Report download started')

    } catch {

      toast.error('Unable to download report.')

    } finally {

      setDownloading(false)

    }

  }

  const handleSendEmail = async () => {

    if (!selectedYear || busy || cooldown > 0) return

    setEmailConfirm(false)
    setSending(true)

    const startCooldown = seconds => {

      const timestamp = Date.now()

      setNow(timestamp)

      setCooldownUntil(timestamp + seconds * 1000)

    }

    try {

      const response = await api.post(
        '/reports/email',
        null,
        {
          params: {
            year: selectedYear,
            type: reportType,
            format,
          },
        }
      )

      startCooldown(60)

      if (response.data.success === true) {

        toast.success(
          response.data.message || 'Report sent successfully'
        )

      } else {

        toast.error(
          response.data.message ||
          'Some email deliveries were unsuccessful.'
        )

      }

    } catch (err) {

      if (err.response?.status === 429) {

        const seconds = Number(
          err.response.data?.retryAfterSeconds || 60
        )

        startCooldown(seconds)

        toast.error('Please wait before sending another report.')

      } else {

        startCooldown(60)

        toast.error(
          err.response?.data?.message ||
          'Unable to confirm email delivery.'
        )

      }

    } finally {

      setSending(false)

    }

  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <FileText size={26} />

          <div>
            <h2>Reports</h2>
            <p>Financial statements and exports</p>
          </div>

        </div>

        <select
          className="finance-year"
          aria-label="Festival year"
          value={selectedYear ?? ''}
          disabled={yearsLoading || busy || emailConfirm || !years.length}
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

      ) : (

        <>

          <div className="card report-summary">

            <h3>Financial Summary — {selectedYear}</h3>

            {loading ? (

              <LoadingScreen
                fullScreen={false}
                message="Loading financial summary..."
              />

            ) : summaryError ? (

              <p className="form-error">{summaryError}</p>

            ) : (

              <div className="financial-grid">

                <div className="report-stat stat-donation">
                  <p>Total Donations</p>
                  <h3>{formatCurrency(summary?.totalDonations)}</h3>
                </div>

                <div className="report-stat stat-expense">
                  <p>Total Expenses</p>
                  <h3>{formatCurrency(summary?.totalExpenses)}</h3>
                </div>

                <div className="report-stat stat-paid">
                  <p>Total Paid</p>
                  <h3>{formatCurrency(summary?.totalPaid)}</h3>
                </div>

                <div className="report-stat stat-outstanding">
                  <p>Outstanding</p>
                  <h3>{formatCurrency(summary?.outstanding)}</h3>
                </div>

              </div>

            )}

          </div>

          <section className="card report-options">

            <h3>Select Report Type</h3>

            <div className="report-type-grid">

              {reportTypes.map(item => {

                const Icon = item.icon

                return (

                  <button
                    type="button"
                    key={item.value}
                    disabled={busy || emailConfirm}
                    aria-pressed={reportType === item.value}
                    className={`report-option ${
                      reportType === item.value
                        ? 'report-option-active'
                        : ''
                    }`}
                    onClick={() => setReportType(item.value)}
                  >

                    <Icon size={24} />

                    <div>
                      <strong>{item.label}</strong>
                      <p>{item.description}</p>
                    </div>

                  </button>

                )

              })}

            </div>

          </section>

          <section className="card report-options">

            <h3>Select File Format</h3>

            <div className="report-format-grid">

              {formats.map(item => {

                const Icon = item.icon

                return (

                  <button
                    type="button"
                    key={item.value}
                    disabled={busy || emailConfirm}
                    aria-pressed={format === item.value}
                    onClick={() => setFormat(item.value)}
                    className={`report-format ${
                      format === item.value
                        ? 'report-option-active'
                        : ''
                    }`}
                  >

                    <Icon size={28} />
                    <strong>{item.label}</strong>

                  </button>

                )

              })}

            </div>

            <p className="finance-notice">

              {format === 'BOTH'
                ? 'Download both reports together as a ZIP file.'
                : format === 'PDF'
                  ? 'Download a formatted PDF document.'
                  : 'Download an editable Excel workbook.'}

            </p>

            <div className="report-actions">

              <button
                className="btn btn-primary"
                disabled={busy || emailConfirm}
                onClick={handleDownload}
              >

                {downloading
                  ? <LoaderCircle size={20} className="finance-spin" />
                  : <Download size={20} />
                }

                {downloading
                  ? 'Preparing Report...'
                  : 'Download Report'}

              </button>

              <button
                className="btn btn-gold"
                disabled={busy || cooldown > 0 || emailConfirm}
                onClick={() => setEmailConfirm(true)}
              >

                {sending
                  ? <LoaderCircle size={20} className="finance-spin" />
                  : <Mail size={20} />
                }

                {sending
                  ? 'Sending...'
                  : cooldown > 0
                    ? `Wait ${cooldown}s`
                    : 'Send to Email'}

              </button>

            </div>

          </section>

        </>

      )}

      {emailConfirm && (

        <div className="report-modal-overlay">

          <section
            className="card report-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="email-confirm-title"
          >

            <div className="report-modal-icon">
              <Mail size={30} />
            </div>

            <h2 id="email-confirm-title">
              Send Financial Report?
            </h2>

            <p>
              The selected report will be sent to the configured committee email recipients.
            </p>

            <div className="finance-notice">

              <p>
                <strong>Festival Year:</strong> {selectedYear}
              </p>

              <p>
                <strong>Report:</strong> {selectedReport.label}
              </p>

              <p>
                <strong>Format:</strong> {format}
              </p>

            </div>

            <div className="form-actions">

              <button
                className="btn btn-outline"
                onClick={() => setEmailConfirm(false)}
              >
                Cancel
              </button>

              <button
                className="btn btn-primary"
                onClick={handleSendEmail}
              >
                <Mail size={18} />
                Confirm & Send
              </button>

            </div>

          </section>

        </div>

      )}

    </div>

  )

}