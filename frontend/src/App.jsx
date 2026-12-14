import {
  Routes,
  Route,
  Navigate,
  Outlet,
  useLocation,
} from 'react-router-dom'

import { useAuth } from './context/AuthContext'

import LoadingScreen from './components/LoadingScreen'

import Login from './pages/Login'
import Home from './pages/Home'
import Donations from './pages/Donations'
import AddDonation from './pages/AddDonation'
import Expenses from './pages/Expenses'
import AddExpense from './pages/AddExpense'
import RecordPayment from './pages/RecordPayment'
import PaymentHistory from './pages/PaymentHistory'
import Reports from './pages/Reports'
import FestivalYears from './pages/FestivalYears'
import BankDetails from './pages/BankDetails'
import UpiQr from './pages/UpiQr'
import Gallery from './pages/Gallery'
import ActivityHistory from './pages/ActivityHistory'
import EmailManagement from './pages/EmailManagement'

import MainLayout from './layouts/MainLayout'


// Protect financial management pages with committee PIN

function ProtectedRoute() {

  const {
    isAuthenticated,
    loading,
    authError,
  } = useAuth()

  const location = useLocation()

  if (loading) {

    return (
      <LoadingScreen
        message="Verifying committee access..."
      />
    )

  }

  if (authError) {

    return (

      <div className="card empty-state">

        <h3>Unable to connect to server</h3>

        <p>Please check your connection and try again.</p>

        <button
          type="button"
          className="btn btn-primary"
          onClick={() => window.location.reload()}
        >
          Try Again
        </button>

      </div>

    )

  }

  if (!isAuthenticated) {

    return (

      <Navigate
        to="/login"
        replace
        state={{ from: location }}
      />

    )

  }

  return <Outlet />

}


export default function App() {

  return (

    <Routes>

      {/* Shared committee PIN */}

      <Route
        path="/login"
        element={<Login />}
      />


      <Route element={<MainLayout />}>

        {/* Public dashboard */}

        <Route
          index
          element={<Home />}
        />


        {/* Committee management features */}

        <Route element={<ProtectedRoute />}>

          <Route
            path="/donations"
            element={<Donations />}
          />

          <Route
            path="/donations/add"
            element={<AddDonation />}
          />

          <Route
            path="/expenses"
            element={<Expenses />}
          />

          <Route
            path="/expenses/add"
            element={<AddExpense />}
          />

          <Route
            path="/expenses/:id/payment"
            element={<RecordPayment />}
          />

          <Route
            path="/expenses/:id/history"
            element={<PaymentHistory />}
          />

          <Route
            path="/reports"
            element={<Reports />}
          />

          <Route
            path="/years"
            element={<FestivalYears />}
          />

          <Route
            path="/bank"
            element={<BankDetails />}
          />

          <Route
            path="/qr"
            element={<UpiQr />}
          />

          <Route
            path="/gallery"
            element={<Gallery />}
          />

          <Route
            path="/audit"
            element={<ActivityHistory />}
          />

          <Route
            path="/emails"
            element={<EmailManagement />}
          />

        </Route>

      </Route>


      {/* Redirect unknown URLs to dashboard */}

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>

  )

}