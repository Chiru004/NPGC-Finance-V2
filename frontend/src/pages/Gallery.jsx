import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowLeft, Images, Upload, Trash2, Plus, X
} from 'lucide-react'
import toast from 'react-hot-toast'

import api from '../services/api'
import { useYear } from '../context/YearContext'
import { formatDateTime } from '../utils/formatters'
import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/committee.css'

export default function Gallery() {

  const { selectedYear } = useYear()

  return <GalleryContent key={selectedYear} />
}

function GalleryContent() {

  const {
    years,
    selectedYear,
    changeYear,
    isYearActive,
    loading: yearsLoading,
  } = useYear()

  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [preview, setPreview] = useState(null)
  const [reload, setReload] = useState(0)
  const [error, setError] = useState('')

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [file, setFile] = useState(null)

  useEffect(() => {

    if (!selectedYear) return

    const controller = new AbortController()

    setLoading(true)
    setError('')

    api.get('/gallery', {
      params: { year: selectedYear },
      signal: controller.signal,
    })
      .then(response => {

        if (!controller.signal.aborted) {
          setPhotos(response.data)
        }

      })
      .catch(() => {

        if (!controller.signal.aborted) {
          setError('Unable to load committee photos.')
        }

      })
      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => controller.abort()

  }, [selectedYear, reload])

  const uploadPhoto = async event => {

    event.preventDefault()

    if (busy || !file || !isYearActive) return

    if (!title.trim()) {
      toast.error('Enter a photo title.')
      return
    }

    if (
      !['image/png', 'image/jpeg'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      toast.error('Choose a PNG or JPEG photo under 5 MB.')
      return
    }

    const formData = new FormData()

    formData.append('year', selectedYear)
    formData.append('title', title.trim())
    formData.append('description', description)
    formData.append('file', file)

    setBusy(true)

    try {

      await api.post('/gallery', formData)

      toast.success('Photo uploaded successfully')

      setTitle('')
      setDescription('')
      setFile(null)
      setShowForm(false)
      setReload(value => value + 1)

    } catch (err) {

      toast.error(
        err.response?.data?.message ||
        'Unable to confirm photo upload.'
      )

    } finally {
      setBusy(false)
    }
  }

  const deletePhoto = async photo => {

    if (busy || !isYearActive) return

    if (!window.confirm(
      `Permanently delete "${photo.title}"?`
    )) return

    setBusy(true)

    try {

      await api.delete(`/gallery/${photo.id}`)

      setPhotos(previous =>
        previous.filter(item => item.id !== photo.id)
      )

      toast.success('Photo deleted')

    } catch {

      toast.error('Unable to confirm deletion.')

    } finally {
      setBusy(false)
    }
  }

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <Images size={26} />

          <div>
            <h2>Committee Gallery</h2>
            <p>Our festival memories</p>
          </div>

        </div>

        {isYearActive && (

          <button
            className="btn btn-gold"
            onClick={() => setShowForm(true)}
            disabled={busy}
          >
            <Plus size={18} />
            Add Photo
          </button>

        )}

      </div>

      <div className="card gallery-toolbar">

        <h3>Festival Memories</h3>

        <select
          className="form-select"
          aria-label="Festival year"
          value={selectedYear ?? ''}
          disabled={busy || showForm || yearsLoading}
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

      {showForm && (

        <form
          className="card finance-form"
          onSubmit={uploadPhoto}
        >

          <h3>Upload Committee Photo</h3>

          <fieldset disabled={busy}>

            <div className="form-group">

              <label className="form-label" htmlFor="photo-title">
                Photo Title
              </label>

              <input
                id="photo-title"
                className="form-input"
                value={title}
                maxLength={255}
                onChange={e => setTitle(e.target.value)}
                placeholder="Ganesh Festival Committee"
                required
              />

            </div>

            <div className="form-group">

              <label className="form-label" htmlFor="photo-description">
                Description
              </label>

              <textarea
                id="photo-description"
                className="form-textarea"
                value={description}
                maxLength={1000}
                onChange={e => setDescription(e.target.value)}
              />

            </div>

            <div className="form-group">

              <label className="form-label" htmlFor="photo-file">
                Select Photo
              </label>

              <input
                id="photo-file"
                type="file"
                className="form-input"
                accept="image/png,image/jpeg"
                onChange={e =>
                  setFile(e.target.files?.[0] || null)
                }
                required
              />

              <p className="page-subtitle">
                Maximum 5 MB, PNG or JPEG.
              </p>

            </div>

          </fieldset>

          <div className="form-actions">

            <button
              type="button"
              className="btn btn-outline"
              disabled={busy}
              onClick={() => {
                setShowForm(false)
                setFile(null)
              }}
            >
              Cancel
            </button>

            <button
              type="submit"
              className="btn btn-primary"
              disabled={busy || !file || !isYearActive}
            >
              <Upload size={18} />
              {busy ? 'Uploading...' : 'Upload Photo'}
            </button>

          </div>

        </form>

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

      ) : !photos.length ? (

        <div className="card empty-state">
          <Images size={45} />
          <h3>No photos available</h3>
          <p>Committee photos for this year will appear here.</p>
        </div>

      ) : (

        <div className="gallery-grid">

          {photos.map(photo => (

            <article className="card gallery-card" key={photo.id}>

              <button
                className="gallery-image-button"
                onClick={() => setPreview(photo)}
                aria-label={`View ${photo.title}`}
              >

                <img
                  src={`/api/gallery/${photo.id}/image`}
                  alt={photo.title}
                  loading="lazy"
                />

              </button>

              <div className="gallery-card-body">

                <h3>{photo.title}</h3>

                <p>{photo.description}</p>

                <p className="gallery-date">
                  {formatDateTime(photo.createdAt)}
                </p>

                {isYearActive && (

                  <button
                    className="btn btn-outline btn-block"
                    disabled={busy}
                    onClick={() => deletePhoto(photo)}
                    style={{ color: 'var(--error)' }}
                  >
                    <Trash2 size={16} />
                    Delete Photo
                  </button>

                )}

              </div>

            </article>

          ))}

        </div>

      )}

      {preview && (

        <div
          className="photo-preview"
          onClick={() => setPreview(null)}
        >

          <button
            className="photo-close"
            aria-label="Close photo"
            onClick={() => setPreview(null)}
          >
            <X size={28} />
          </button>

          <img
            src={`/api/gallery/${preview.id}/image`}
            alt={preview.title}
            onClick={e => e.stopPropagation()}
          />

          <h3>{preview.title}</h3>

        </div>

      )}

    </div>

  )
}