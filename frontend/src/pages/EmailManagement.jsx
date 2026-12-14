import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import {
  ArrowLeft,
  Mail,
  Plus,
  Trash2,
  ShieldCheck,
  ShieldAlert,
  CheckCircle,
  X,
  Save,
  LoaderCircle,
  ToggleLeft,
  ToggleRight,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/email.css'

export default function EmailManagement() {

  const [recipients, setRecipients] = useState([])

  const [allowed, setAllowed] = useState(false)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [reload, setReload] = useState(0)

  const [form, setForm] = useState({
    name: '',
    email: '',
  })

  useEffect(() => {

    const controller = new AbortController()

    const loadRecipients = async () => {

      setLoading(true)
      setError('')

      try {

        const permission = await api.get(
          '/email-recipients/permission',
          { signal: controller.signal }
        )

        if (controller.signal.aborted) return

        setAllowed(permission.data.allowed === true)

        if (!permission.data.allowed) return

        const response = await api.get(
          '/email-recipients',
          { signal: controller.signal }
        )

        if (!controller.signal.aborted) {

          setRecipients(response.data)

        }

      } catch {

        if (!controller.signal.aborted) {

          setError('Unable to load email recipients.')

        }

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false)

        }

      }

    }

    loadRecipients()

    return () => controller.abort()

  }, [reload])


  const enabledCount = recipients.filter(
    item => item.enabled
  ).length


  const addRecipient = async event => {

    event.preventDefault()

    if (busy || !allowed) return

    if (recipients.length >= 20) {

      toast.error('Maximum 20 recipients allowed.')

      return

    }

    setBusy(true)

    try {

      await api.post('/email-recipients', {

        name: form.name.trim(),

        email: form.email.trim().toLowerCase(),

      })

      toast.success('Email recipient added')

      setForm({
        name: '',
        email: '',
      })

      setShowForm(false)

      setReload(value => value + 1)

    } catch (err) {

      toast.error(
        err.response?.data?.message ||
        'Unable to add recipient. Check for duplicate addresses.'
      )

    } finally {

      setBusy(false)

    }

  }


  const toggleRecipient = async recipient => {

    if (busy || !allowed) return

    setBusy(true)

    try {

      const response = await api.patch(

        `/email-recipients/${recipient.id}/status`,

        {
          enabled: !recipient.enabled,
        }

      )

      setRecipients(previous =>
        previous.map(item =>
          item.id === recipient.id
            ? response.data
            : item
        )
      )

      toast.success(
        recipient.enabled
          ? 'Email notifications disabled'
          : 'Email notifications enabled'
      )

    } catch {

      toast.error('Unable to update recipient.')

    } finally {

      setBusy(false)

    }

  }


  const deleteRecipient = async recipient => {

    if (busy || !allowed) return

    if (!window.confirm(
      `Remove ${recipient.name} (${recipient.email}) from committee email recipients?`
    )) return

    setBusy(true)

    try {

      await api.delete(
        `/email-recipients/${recipient.id}`
      )

      setRecipients(previous =>
        previous.filter(
          item => item.id !== recipient.id
        )
      )

      toast.success('Email recipient removed')

    } catch {

      toast.error('Unable to remove recipient.')

    } finally {

      setBusy(false)

    }

  }


  if (loading) {

    return (

      <LoadingScreen

        fullScreen={false}

        message="Loading email management..."

      />

    )

  }


  if (error) {

    return (

      <div className="card empty-state">

        <Mail size={40} />

        <p>{error}</p>

        <button

          className="btn btn-primary"

          onClick={() =>
            setReload(value => value + 1)
          }

        >

          Try Again

        </button>

      </div>

    )

  }


  if (!allowed) {

    return (

      <div className="card empty-state">

        <ShieldAlert size={48} />

        <h2>Access Restricted</h2>

        <p>

          Only the authorized administrator can
          manage committee email recipients.

        </p>

        <Link to="/" className="btn btn-primary">

          Back to Home

        </Link>

      </div>

    )

  }


  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link

            to="/"

            className="icon-button"

            aria-label="Back"

          >

            <ArrowLeft size={22} />

          </Link>

          <Mail size={27} />

          <div>

            <h2>Email Management</h2>

            <p>Committee notification recipients</p>

          </div>

        </div>

        <button

          className="btn btn-gold"

          disabled={busy || recipients.length >= 20}

          onClick={() => setShowForm(true)}

        >

          <Plus size={18} />

          Add Email

        </button>

      </div>


      <div className="finance-summary expense-summary">

        <p>Registered Email Recipients</p>

        <h1>{recipients.length} / 20</h1>

        <div className="expense-summary-grid">

          <div>

            <p>Enabled</p>

            <h3>{enabledCount}</h3>

          </div>

          <div>

            <p>Disabled</p>

            <h3>

              {recipients.length - enabledCount}

            </h3>

          </div>

        </div>

      </div>


      <div className="email-security-notice">

        <ShieldCheck size={25} />

        <div>

          <strong>Administrator Access</strong>

          <p>

            Only add verified committee email addresses.
            Enabled recipients will receive confidential
            financial notifications and requested reports.

          </p>

        </div>

      </div>


      {enabledCount === 0 && (

        <div className="finance-error">

          No enabled recipients. Automatic financial
          emails cannot be delivered until at least
          one recipient is enabled.

        </div>

      )}


      <div className="email-recipient-grid">

        {recipients.map(recipient => (

          <article

            className="card email-recipient-card"

            key={recipient.id}

          >

            <div className="email-recipient-top">

              <div className="email-avatar">

                <Mail size={25} />

              </div>

              <div className="email-recipient-info">

                <h3>{recipient.name}</h3>

                <p>{recipient.email}</p>

              </div>

            </div>


            <div className="email-recipient-bottom">

              <span

                className={`status-label ${
                  recipient.enabled
                    ? 'status-paid'
                    : 'status-unpaid'
                }`}

              >

                {recipient.enabled
                  ? 'Enabled'
                  : 'Disabled'}

              </span>


              <div className="email-recipient-actions">

                <button

                  type="button"

                  className="icon-button"

                  disabled={busy}

                  onClick={() =>
                    toggleRecipient(recipient)
                  }

                  aria-label={
                    recipient.enabled
                      ? 'Disable recipient'
                      : 'Enable recipient'
                  }

                  style={{

                    color: recipient.enabled
                      ? 'var(--success)'
                      : 'var(--text-muted)',

                  }}

                >

                  {recipient.enabled

                    ? <ToggleRight size={34} />

                    : <ToggleLeft size={34} />

                  }

                </button>


                <button

                  className="icon-button"

                  type="button"

                  disabled={busy}

                  onClick={() =>
                    deleteRecipient(recipient)
                  }

                  aria-label="Remove recipient"

                  style={{ color: 'var(--error)' }}

                >

                  <Trash2 size={20} />

                </button>

              </div>

            </div>

          </article>

        ))}

      </div>


      {!recipients.length && (

        <div className="card empty-state">

          <Mail size={45} />

          <h3>No email recipients added</h3>

          <p>Add your committee members' email addresses.</p>

          <button

            className="btn btn-primary"

            onClick={() => setShowForm(true)}

          >

            <Plus size={18} />

            Add First Recipient

          </button>

        </div>

      )}


      <div className="card email-notification-settings">

        <h3>Included Notifications</h3>

        <p className="page-subtitle">

          Enabled recipients receive the following emails
          when email delivery is configured and active.

        </p>

        {[

          'New donation received',

          'New expense created',

          'Advance payment recorded',

          'Partial payment recorded',

          'Final expense settlement',

          'Requested PDF financial reports',

          'Requested Excel financial reports',

        ].map(item => (

          <div

            className="email-notification-row"

            key={item}

          >

            <CheckCircle

              size={19}

              color="var(--success)"

            />

            <span>{item}</span>

          </div>

        ))}

      </div>


      {showForm && (

        <div className="email-modal-overlay">

          <form

            className="card email-modal"

            onSubmit={addRecipient}

            role="dialog"

            aria-modal="true"

            aria-labelledby="email-modal-title"

          >

            <div className="email-modal-heading">

              <h2 id="email-modal-title">

                Add Email Recipient

              </h2>

              <button

                type="button"

                className="icon-button"

                disabled={busy}

                aria-label="Close"

                onClick={() => setShowForm(false)}

              >

                <X size={23} />

              </button>

            </div>


            <div className="form-group">

              <label

                className="form-label"

                htmlFor="recipientName"

              >

                Committee Member Name *

              </label>

              <input

                id="recipientName"

                className="form-input"

                placeholder="Enter member name"

                value={form.name}

                maxLength={100}

                disabled={busy}

                onChange={event =>
                  setForm(previous => ({
                    ...previous,
                    name: event.target.value,
                  }))
                }

                required

              />

            </div>


            <div className="form-group">

              <label

                className="form-label"

                htmlFor="recipientEmail"

              >

                Email Address *

              </label>

              <input

                id="recipientEmail"

                type="email"

                className="form-input"

                placeholder="Enter committee email"

                value={form.email}

                maxLength={254}

                autoCapitalize="none"

                disabled={busy}

                onChange={event =>
                  setForm(previous => ({
                    ...previous,
                    email: event.target.value,
                  }))
                }

                required

              />

            </div>


            <div className="finance-notice">

              Verify the email address before adding it.
              This recipient will receive confidential
              committee financial information.

            </div>


            <div className="form-actions">

              <button

                type="button"

                className="btn btn-outline"

                disabled={busy}

                onClick={() => setShowForm(false)}

              >

                Cancel

              </button>

              <button

                type="submit"

                className="btn btn-primary"

                disabled={busy}

              >

                {busy

                  ? <LoaderCircle
                      size={18}
                      className="finance-spin"
                    />

                  : <Save size={18} />

                }

                {busy ? 'Adding...' : 'Add Recipient'}

              </button>

            </div>

          </form>

        </div>

      )}

    </div>

  )

}