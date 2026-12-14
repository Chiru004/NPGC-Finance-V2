import {
  Routes,
  Route,
  Navigate,
} from 'react-router-dom'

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
import UserManagement from './pages/UserManagement'

import ProtectedRoute from './components/ProtectedRoute'
import MainLayout from './layouts/MainLayout'

export default function App() {

  return (

    <Routes>

      <Route
        path="/login"
        element={<Login />}
      />

      <Route element={<ProtectedRoute />}>

        <Route element={<MainLayout />}>

          <Route index element={<Home />} />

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

          <Route
            path="/users"
            element={<UserManagement />}
          />

        </Route>

      </Route>

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />

    </Routes>

  )

}