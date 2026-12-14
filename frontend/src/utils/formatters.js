// Format amounts using Indian currency notation

export const formatCurrency = (amount) => {

  if (amount === null || amount === undefined || amount === '') {
    return '—'
  }

  const value = Number(amount)

  if (!Number.isFinite(value)) {
    return '—'
  }

  return new Intl.NumberFormat('en-IN', {

    style: 'currency',

    currency: 'INR',

    minimumFractionDigits: 0,

    maximumFractionDigits: 2,

  }).format(value)

}


// Format dates for display

export const formatDate = (date) => {

  if (!date) {
    return '—'
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('en-IN', {

    day: '2-digit',

    month: 'short',

    year: 'numeric',

    timeZone: 'Asia/Kolkata',

  }).format(parsedDate)

}


// Format timestamps using Indian Standard Time

export const formatDateTime = (date) => {

  if (!date) {
    return '—'
  }

  const parsedDate = new Date(date)

  if (Number.isNaN(parsedDate.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('en-IN', {

    day: '2-digit',

    month: 'short',

    year: 'numeric',

    hour: '2-digit',

    minute: '2-digit',

    hour12: true,

    timeZone: 'Asia/Kolkata',

  }).format(parsedDate)

}


// Get today's date in IST for form inputs

export const getTodayDate = () => {

  const parts = new Intl.DateTimeFormat('en-GB', {

    year: 'numeric',

    month: '2-digit',

    day: '2-digit',

    timeZone: 'Asia/Kolkata',

  }).formatToParts(new Date())

  const year = parts.find(
    part => part.type === 'year'
  ).value

  const month = parts.find(
    part => part.type === 'month'
  ).value

  const day = parts.find(
    part => part.type === 'day'
  ).value

  return `${year}-${month}-${day}`

}


// Calculate expense payment progress

export const calculatePaymentPercentage = (
  paid,
  total
) => {

  const paidAmount = Number(paid)

  const totalAmount = Number(total)

  if (
    !Number.isFinite(paidAmount) ||
    !Number.isFinite(totalAmount) ||
    totalAmount <= 0
  ) {
    return 0
  }

  const percentage =
    (paidAmount / totalAmount) * 100

  return Math.min(
    100,
    Math.max(0, percentage)
  )

}


// Format expense payment status

export const formatPaymentStatus = (status) => {

  const statuses = {

    UNPAID: 'Unpaid',

    PARTIALLY_PAID: 'Partially Paid',

    FULLY_PAID: 'Fully Paid',

  }

  return statuses[status] || 'Unknown'

}


// Format payment type

export const formatPaymentType = (type) => {

  const types = {

    ADVANCE: 'Advance Payment',

    PARTIAL: 'Partial Payment',

    FINAL: 'Final Payment',

  }

  return types[type] || type || '—'

}


// Get readable initials from a member's name

export const getInitials = (name) => {

  if (!name || !name.trim()) {
    return 'NP'
  }

  return name

    .trim()

    .split(/\s+/)

    .slice(0, 2)

    .map(word => word[0].toUpperCase())

    .join('')

}


// Automatic copyright year

export const getCopyrightYear = () => {

  return new Intl.DateTimeFormat('en-IN', {

    year: 'numeric',

    timeZone: 'Asia/Kolkata',

  }).format(new Date())

}