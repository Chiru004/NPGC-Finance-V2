import { useEffect, useState } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'

import {
  House,
  HandCoins,
  Wallet,
  FileText,
  Landmark,
  QrCode,
  Menu,
  X,
  Moon,
  Sun,
  Images,
  History,
  LogOut,
  UserCircle,
  CalendarDays,
  Mail,
  Users,
} from 'lucide-react'

import toast from 'react-hot-toast'

import api from '../services/api'

import { useAuth } from '../context/AuthContext'
import { useTheme } from '../context/ThemeContext'

import Footer from '../components/Footer'

import '../styles/layout.css'

const navigation = [

  { path: '/', label: 'Home', icon: House },

  { path: '/donations', label: 'Donations', icon: HandCoins },

  { path: '/expenses', label: 'Expenses', icon: Wallet },

  { path: '/reports', label: 'Reports', icon: FileText },

]

export default function MainLayout() {

  const { user, logout } = useAuth()

  const { isDarkMode, toggleTheme } = useTheme()

  const isAdmin = user?.username === 'chirudeep'

  const [menuOpen, setMenuOpen] = useState(false)

  const [loggingOut, setLoggingOut] = useState(false)

  const [canManageEmails, setCanManageEmails] =
    useState(false)


  useEffect(() => {

    const controller = new AbortController()

    setCanManageEmails(false)

    api.get('/email-recipients/permission', {

      signal: controller.signal,

    })

      .then(response => {

        if (!controller.signal.aborted) {

          setCanManageEmails(
            response.data.allowed === true
          )

        }

      })

      .catch(() => {

        if (!controller.signal.aborted) {

          setCanManageEmails(false)

        }

      })

    return () => controller.abort()

  }, [user?.username])


  const closeMenu = () => setMenuOpen(false)


  const handleLogout = async () => {

    if (loggingOut) return

    setLoggingOut(true)

    try {

      await logout()

      closeMenu()

      toast.success('Logged out successfully')

    } catch {

      toast.error(
        'Unable to logout. Please try again.'
      )

    } finally {

      setLoggingOut(false)

    }

  }


  return (

    <div className="app-container">

      <header className="main-header">

        <div className="header-inner">

          <Link to="/" className="header-brand">

            <div className="header-logo">

              <Wallet size={27} />

            </div>

            <div>

              <h1>NPGC Finance</h1>

              <p>Nagarampalem Ganesh Committee</p>

            </div>

          </Link>


          <div className="header-actions">

            <Link

              to="/bank"

              className="header-action"

              aria-label="Bank details"

              title="Bank Details"

            >

              <Landmark size={22} />

              <span>Bank Details</span>

            </Link>


            <Link

              to="/qr"

              className="header-action"

              aria-label="UPI QR code"

              title="UPI QR"

            >

              <QrCode size={22} />

              <span>UPI QR</span>

            </Link>


            <button

              type="button"

              className="header-action"

              onClick={() => setMenuOpen(true)}

              aria-label="Open menu"

              aria-expanded={menuOpen}

            >

              <Menu size={26} />

            </button>

          </div>

        </div>

      </header>


      <main className="page-container">

        <Outlet />

        <Footer />

      </main>


      <nav

        className="bottom-navigation"

        aria-label="Main navigation"

      >

        <div className="navigation-inner">

          {navigation.map(item => {

            const Icon = item.icon

            return (

              <NavLink

                key={item.path}

                to={item.path}

                end={item.path === '/'}

                className={({ isActive }) =>
                  `navigation-item ${
                    isActive ? 'navigation-active' : ''
                  }`
                }

              >

                <Icon size={23} />

                <span>{item.label}</span>

              </NavLink>

            )

          })}

        </div>

      </nav>


      {menuOpen && (

        <div

          className="menu-overlay"

          onClick={closeMenu}

        >

          <aside

            className="side-menu"

            onClick={event => event.stopPropagation()}

            aria-label="Committee menu"

          >

            <div className="menu-heading">

              <h2>NPGC Finance</h2>

              <button

                type="button"

                className="icon-button"

                onClick={closeMenu}

                aria-label="Close menu"

              >

                <X size={24} />

              </button>

            </div>


            <div className="menu-profile">

              <UserCircle size={44} />

              <div>

                <strong>

                  {user?.fullName || user?.username}

                </strong>

                <p>

                  {isAdmin
                    ? 'Administrator'
                    : 'Committee Member'}

                </p>

              </div>

            </div>


            <div className="menu-links">

              <Link to="/bank" onClick={closeMenu}>

                <Landmark size={21} />

                Bank Details

              </Link>


              <Link to="/qr" onClick={closeMenu}>

                <QrCode size={21} />

                UPI QR Code

              </Link>


              <Link to="/gallery" onClick={closeMenu}>

                <Images size={21} />

                Committee Gallery

              </Link>


              <Link to="/audit" onClick={closeMenu}>

                <History size={21} />

                Activity History

              </Link>


              <Link to="/years" onClick={closeMenu}>

                <CalendarDays size={21} />

                Festival Years

              </Link>


              {canManageEmails && (

                <Link

                  to="/emails"

                  onClick={closeMenu}

                >

                  <Mail size={21} />

                  Email Management

                </Link>

              )}


              {isAdmin && (

                <Link

                  to="/users"

                  onClick={closeMenu}

                >

                  <Users size={21} />

                  User Management

                </Link>

              )}


              <button

                type="button"

                onClick={toggleTheme}

              >

                {isDarkMode

                  ? <Sun size={21} />

                  : <Moon size={21} />

                }

                {isDarkMode
                  ? 'Light Mode'
                  : 'Dark Mode'}

              </button>


              <button

                type="button"

                className="menu-logout"

                onClick={handleLogout}

                disabled={loggingOut}

              >

                <LogOut size={21} />

                {loggingOut
                  ? 'Logging out...'
                  : 'Logout'}

              </button>

            </div>


            <Footer />

          </aside>

        </div>

      )}

    </div>

  )

}