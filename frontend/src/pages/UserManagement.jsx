import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

import {
  Users,
  UserPlus,
  ArrowLeft,
  ShieldCheck,
  Eye,
  EyeOff,
  RefreshCw,
} from 'lucide-react'

import api from '../services/api'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'
import '../styles/users.css'

export default function UserManagement() {

  const [allowed, setAllowed] = useState(null)
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [reload, setReload] = useState(0)

  const [maxUsers, setMaxUsers] = useState(20)
  const [showPassword, setShowPassword] = useState(false)

  const [form, setForm] = useState({
    fullName: '',
    username: '',
    password: '',
  })

  useEffect(() => {

    const controller = new AbortController()

    const loadMembers = async () => {

      setLoading(true)
      setError('')

      try {

        const permission = await api.get(
          '/users/permission',
          { signal: controller.signal }
        )

        if (controller.signal.aborted) return

        setAllowed(permission.data.allowed === true)

        if (!permission.data.allowed) return

        const response = await api.get('/users', {
          signal: controller.signal,
        })

        if (controller.signal.aborted) return

        setMembers(response.data.members || [])
        setMaxUsers(response.data.maxUsers || 20)

      } catch {

        if (!controller.signal.aborted) {

          setError('Unable to load committee members.')

        }

      } finally {

        if (!controller.signal.aborted) {

          setLoading(false)

        }

      }

    }

    loadMembers()

    return () => controller.abort()

  }, [reload])

  const updateField = event => {

    const { name, value } = event.target

    setForm(previous => ({
      ...previous,
      [name]: value,
    }))

  }

  const handleCreate = async event => {

    event.preventDefault()

    if (saving || !allowed) return

    if (members.length >= maxUsers) {

      toast.error('Maximum member limit reached.')
      return

    }

    const username = form.username.trim().toLowerCase()
    const fullName = form.fullName.trim()

    if (!fullName || fullName.length > 100) {

      toast.error('Enter a valid full name.')
      return

    }

    if (!/^[a-z0-9_.-]{3,50}$/.test(username)) {

      toast.error('Enter a valid username.')
      return

    }

    if (
      form.password.length < 12 ||
      !form.password.trim() ||
      new TextEncoder().encode(form.password).length > 72
    ) {

      toast.error(
        'Password must contain at least 12 characters and at most 72 UTF-8 bytes.'
      )

      return

    }

    setSaving(true)

    try {

      await api.post('/users', {
        fullName,
        username,
        password: form.password,
      })

      toast.success('Committee member created successfully!')

      setForm({
        fullName: '',
        username: '',
        password: '',
      })

      setShowPassword(false)

      setReload(value => value + 1)

    } catch (error) {

      toast.error(
        error.response?.data?.detail ||
        error.response?.data?.message ||
        'Unable to create member. Refresh before retrying.'
      )

    } finally {

      setSaving(false)

    }

  }

  if (loading) {

    return (
      <LoadingScreen
        fullScreen={false}
        message="Loading committee members..."
      />
    )

  }

  if (error) {

    return (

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

    )

  }

  if (!allowed) {

    return (

      <div className="card empty-state">

        <ShieldCheck size={45} />

        <h3>Access Restricted</h3>

        <p>Only the administrator can manage members.</p>

        <Link to="/" className="btn btn-primary">
          Return Home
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
            <ArrowLeft size={21} />
          </Link>

          <Users size={27} />

          <div>
            <h2>User Management</h2>
            <p>Manage committee members</p>
          </div>

        </div>

      </div>

      <div className="users-summary">

        <p>Registered Members</p>

        <h1>{members.length} / {maxUsers}</h1>

        <div className="users-progress">

          <div
            style={{
              width: `${Math.min(
                100,
                members.length / maxUsers * 100
              )}%`,
            }}
          />

        </div>

        <p>
          {Math.max(0, maxUsers - members.length)}
          {' '}member slots available
        </p>

      </div>

      <form
        className="card users-form"
        onSubmit={handleCreate}
      >

        <h3>
          <UserPlus size={22} />
          Add Committee Member
        </h3>

        <label htmlFor="member-name">
          Full Name
        </label>

        <input
          id="member-name"
          name="fullName"
          placeholder="Enter member's full name"
          value={form.fullName}
          onChange={updateField}
          maxLength={100}
          required
        />

        <label htmlFor="member-username">
          Username
        </label>

        <input
          id="member-username"
          name="username"
          placeholder="Enter unique username"
          value={form.username}
          onChange={updateField}
          minLength={3}
          maxLength={50}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          required
        />

        <label htmlFor="member-password">
          Initial Password
        </label>

        <div className="users-password">

          <input
            id="member-password"
            name="password"
            type={showPassword ? 'text' : 'password'}
            placeholder="Minimum 12 characters"
            value={form.password}
            onChange={updateField}
            minLength={12}
            maxLength={72}
            autoComplete="new-password"
            required
          />

          <button
            type="button"
            className="icon-button"
            aria-label={
              showPassword
                ? 'Hide password'
                : 'Show password'
            }
            onClick={() => setShowPassword(value => !value)}
          >

            {showPassword
              ? <EyeOff size={20} />
              : <Eye size={20} />}

          </button>

        </div>

        <button
          type="submit"
          className="btn btn-primary btn-block"
          disabled={
            saving ||
            members.length >= maxUsers
          }
        >

          <UserPlus size={19} />

          {saving ? 'Creating Member...' : 'Create Member'}

        </button>

        <p className="users-note">
          Share the login credentials privately with the member.
        </p>

      </form>

      <div className="users-list-heading">

        <h3>Registered Members</h3>

        <button
          className="icon-button"
          aria-label="Refresh members"
          onClick={() => setReload(value => value + 1)}
        >
          <RefreshCw size={20} />
        </button>

      </div>

      <div className="finance-list">

        {members.map(member => (

          <article
            className="card users-member"
            key={member.id}
          >

            <div className="users-avatar">

              {member.fullName
                ?.charAt(0)
                ?.toUpperCase() || 'U'}

            </div>

            <div className="users-member-info">

              <h3>{member.fullName}</h3>

              <p>@{member.username}</p>

              <span>

                {member.role === 'ADMIN'
                  ? 'Administrator'
                  : 'Committee Member'}

              </span>

            </div>

            <div className="users-member-status">

              {member.role === 'ADMIN' && (
                <ShieldCheck size={22} />
              )}

              <span
                className={
                  member.enabled
                    ? 'users-active'
                    : 'users-disabled'
                }
              >

                {member.enabled ? 'Active' : 'Disabled'}

              </span>

            </div>

          </article>

        ))}

      </div>

    </div>

  )

}