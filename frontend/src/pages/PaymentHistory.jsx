import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'

import {
  ArrowLeft,
  History,
  CircleCheck,
  Wallet,
} from 'lucide-react'

import api from '../services/api'

import {
  formatCurrency,
  formatDate,
  formatPaymentType,
  calculatePaymentPercentage,
} from '../utils/formatters'

import LoadingScreen from '../components/LoadingScreen'

import '../styles/finance.css'

export default function PaymentHistory() {

  const { id } = useParams()

  const [details, setDetails] = useState(null)
  const [payments, setPayments] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {

    const controller = new AbortController()

    setLoading(true)
    setError('')
    setDetails(null)
    setPayments([])

    Promise.all([

      api.get(`/expenses/${id}`, {
        signal: controller.signal,
      }),

      api.get(`/expenses/${id}/payments`, {
        signal: controller.signal,
      }),

    ])

      .then(([expenseResponse, paymentResponse]) => {

        if (!controller.signal.aborted) {

          setDetails(expenseResponse.data)

          setPayments(paymentResponse.data)

        }

      })

      .catch(() => {

        if (!controller.signal.aborted) {
          setError('Unable to load payment history.')
        }

      })

      .finally(() => {

        if (!controller.signal.aborted) {
          setLoading(false)
        }

      })

    return () => controller.abort()

  }, [id])

  if (loading) {
    return (
      <LoadingScreen
        fullScreen={false}
        message="Loading payment history..."
      />
    )
  }

  if (error || !details) {
    return (
      <div className="card empty-state">
        <p>{error || 'Expense not found.'}</p>
        <Link to="/expenses" className="btn btn-primary">
          Back to Expenses
        </Link>
      </div>
    )
  }

  const percentage =
    calculatePaymentPercentage(
      details.totalPaid,
      details.totalAmount
    )

  return (

    <div className="finance-page">

      <div className="finance-heading">

        <div className="finance-heading-left">

          <Link to="/expenses" className="icon-button" aria-label="Back">
            <ArrowLeft size={22} />
          </Link>

          <History size={26} />

          <div>
            <h2>Payment History</h2>
            <p>{details.expense.expenseName}</p>
          </div>

        </div>

      </div>

      <div className="finance-summary expense-summary">

        <p>Total Expense</p>

        <h1>
          {formatCurrency(details.totalAmount)}
        </h1>

        <div className="expense-summary-grid">

          <div>
            <p>Total Paid</p>
            <h3>{formatCurrency(details.totalPaid)}</h3>
          </div>

          <div>
            <p>Outstanding</p>
            <h3>{formatCurrency(details.outstanding)}</h3>
          </div>

        </div>

      </div>

      <div className="card expense-record">

        <h3>Payment Progress</h3>

        <div className="progress-track">

          <div
            className="progress-fill"
            style={{ width: `${percentage}%` }}
          />

        </div>

        <p>{percentage.toFixed(1)}% completed</p>

      </div>

      <h3>Recorded Payments ({payments.length})</h3>

      {!payments.length ? (

        <div className="card empty-state">
          <Wallet size={42} />
          <h3>No payments recorded</h3>
        </div>

      ) : (

        <div className="finance-list">

          {payments.map(payment => (

            <article
              className="card expense-record"
              key={payment.id}
            >

              <div className="expense-record-heading">

                <div>

                  <h3>
                    {formatPaymentType(payment.paymentType)}
                  </h3>

                  <p>
                    {formatDate(payment.paymentDate)}
                  </p>

                </div>

                <strong
                  className="amount amount-donation"
                  style={{ fontSize: '22px' }}
                >
                  {formatCurrency(payment.amount)}
                </strong>

              </div>

              <div className="record-details">

                <p>
                  <strong>Paid by: </strong>
                  {payment.paidBy || '—'}
                </p>

                <p>
                  <strong>Remarks: </strong>
                  {payment.remarks || '—'}
                </p>

                {payment.paymentType === 'FINAL' && (
                  <span className="status-label status-paid">
                    <CircleCheck size={15} />
                    Final Settlement
                  </span>
                )}

              </div>

            </article>

          ))}

        </div>

      )}

    </div>

  )

}