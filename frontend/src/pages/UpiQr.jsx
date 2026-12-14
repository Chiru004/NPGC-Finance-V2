import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, QrCode, Download, Upload
} from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../services/api'
import { useYear } from '../context/YearContext'
import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/committee.css'

export default function UpiQr() {

  const { selectedYear } = useYear()

  return <QrContent key={selectedYear} />
}

function QrContent() {

  const {
    selectedYear,
    years,
    changeYear,
    isYearActive,
    loading: yearsLoading,
  } = useYear()

  const [imageUrl, setImageUrl] = useState('')
  const [contentType, setContentType] = useState('')
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    let objectUrl = ''

    setLoading(true)
    setImageUrl('')
    setError('')

    api.get('/bank/qr', {
      params: { year: selectedYear },
      responseType: 'blob',
      signal: controller.signal,
    })
      .then(response => {

        if (controller.signal.aborted) return

        if (!response.data.type.startsWith('image/')) {
          throw new Error('Invalid image response')
        }

        objectUrl = URL.createObjectURL(response.data)

        setContentType(response.data.type)
        setImageUrl(objectUrl)

      })
      .catch(err => {

        if (controller.signal.aborted) return

        if (err.response?.status !== 404) {
          setError('Unable to load QR code.')
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => {

      controller.abort()

      if (objectUrl) {
        URL.revokeObjectURL(objectUrl)
      }

    }

  }, [selectedYear, reload])

  const uploadQr = async event => {

    event.preventDefault()

    if (!file || uploading || !isYearActive) return

    if (
      !['image/png', 'image/jpeg'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      toast.error('Choose a PNG or JPEG image under 5 MB.')
      return
    }

    if (!window.confirm(
      `Upload this QR code for ${selectedYear}? Ensure it belongs to the correct committee account.`
    )) return

    const formData = new FormData()
    formData.append('file', file)

    setUploading(true)

    try {

      await api.post('/bank/qr', formData, {
        params: { year: selectedYear },
      })

      toast.success('QR code uploaded')
      setFile(null)
      event.target.reset()
      setReload(value => value + 1)

    } catch (err) {

      toast.error(
        err.response?.data?.message ||
        'Unable to upload QR code. Check bank details first.'
      )

    } finally {
      setUploading(false)
    }

  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <QrCode size={26} />

          <div>
            <h2>UPI QR Code</h2>
            <p>Committee donation QR</p>
          </div>

        </div>

        <select
          className="finance-year"
          aria-label="Festival year"
          value={selectedYear ?? ''}
          disabled={uploading || yearsLoading}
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

      ) : (

        <>

          <div className="card qr-card">

            <h2>Nagarampalem Ganesh Committee</h2>

            <p className="page-subtitle">
              Scan to contribute
            </p>

            {imageUrl ? (

              <div className="qr-image-container">

                <img
                  src={imageUrl}
                  alt="Committee donation UPI QR code"
                />

              </div>

            ) : (

              <div className="empty-state">

                <QrCode size={70} />

                <p>{error || 'No QR code uploaded for this year.'}</p>

                {error && (
                  <button
                    className="btn btn-outline"
                    onClick={() => setReload(value => value + 1)}
                  >
                    Try Again
                  </button>
                )}

              </div>

            )}

            {imageUrl && (

              <a
                href={imageUrl}
                download={`NPGC_UPI_${selectedYear}.${
                  contentType === 'image/png' ? 'png' : 'jpg'
                }`}
                className="btn btn-primary btn-block"
              >
                <Download size={20} />
                Download QR Code
              </a>

            )}

            <Link to="/bank" className="btn btn-outline btn-block">
              View Bank Details
            </Link>

            <div className="finance-notice">
              Verify the recipient name in your UPI application
              before making any payment.
            </div>

          </div>

          {isYearActive && (

            <form
              className="card finance-form"
              onSubmit={uploadQr}
            >

              <h3>
                {imageUrl ? 'Replace QR Code' : 'Upload QR Code'}
              </h3>

              <input
                type="file"
                className="form-input"
                accept="image/png,image/jpeg"
                disabled={uploading}
                onChange={e => setFile(e.target.files?.[0] || null)}
                required
              />

              <p className="page-subtitle">
                PNG or JPEG, maximum 5 MB.
              </p>

              <button
                type="submit"
                className="btn btn-gold btn-block"
                disabled={!file || uploading}
                style={{ marginTop: 15 }}
              >
                <Upload size={19} />
                {uploading ? 'Uploading...' : 'Upload QR'}
              </button>

            </form>

          )}

        </>

      )}

    </div>

  )
}