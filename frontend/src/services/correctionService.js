import api from './api'
import toast from 'react-hot-toast'

export const checkCorrectionPermission = async () => {

  try {

    const response = await api.get(
      '/corrections/permission'
    )

    return response.data.allowed === true

  } catch {

    return false

  }

}

export const deleteFinancialRecord = async (
  endpoint,
  recordName
) => {

  const reason = window.prompt(
    `Enter the reason for deleting ${recordName}:`
  )

  if (reason === null) return false

  if (!reason.trim() || reason.length > 500) {

    toast.error(
      'Enter a valid reason (maximum 500 characters).'
    )

    return false

  }

  const confirmed = window.confirm(
    `Permanently delete ${recordName}?\n\n` +
    'The financial balance will be recalculated ' +
    'and this correction will be recorded in activity history.'
  )

  if (!confirmed) return false

  try {

    const response = await api.delete(endpoint, {

      data: {
        reason: reason.trim(),
      },

    })

    toast.success(
      response.data.message || 'Record deleted successfully'
    )

    return true

  } catch (error) {

    toast.error(
      error.response?.data?.detail ||
      error.response?.data?.message ||
      'Unable to confirm deletion. Refresh records before retrying.'
    )

    return false

  }

}

export const deleteDonation = async donation => {

  return deleteFinancialRecord(

    `/corrections/donations/${donation.id}`,

    `donation from ${donation.donorName}`

  )

}

export const deleteExpense = async expense => {

  return deleteFinancialRecord(

    `/corrections/expenses/${expense.id}`,

    `expense "${expense.expenseName}"`

  )

}

export const deletePayment = async (
  expenseId,
  payment
) => {

  return deleteFinancialRecord(

    `/corrections/expenses/${expenseId}/payments/${payment.id}`,

    `payment of ₹${payment.amount}`

  )

}

export const editOpeningBalance = async festivalYear => {

  const input = window.prompt(

    `Enter the corrected opening balance for ${festivalYear.year}:`,

    String(festivalYear.openingBalance ?? 0)

  )

  if (input === null) return false

  const amount = input.trim()

  if (
    !/^\d{1,13}(\.\d{1,2})?$/.test(amount)
  ) {

    toast.error('Enter a valid non-negative amount.')

    return false

  }

  const confirmed = window.confirm(

    `Change the ${festivalYear.year} opening balance ` +
    `from ₹${festivalYear.openingBalance} to ₹${amount}?`

  )

  if (!confirmed) return false

  try {

    const response = await api.patch(

      `/corrections/years/${festivalYear.year}/opening-balance`,

      {
        openingBalance: amount,
      }

    )

    toast.success(
      response.data.message ||
      'Opening balance updated successfully'
    )

    return true

  } catch (error) {

    toast.error(
      error.response?.data?.detail ||
      error.response?.data?.message ||
      'Unable to update opening balance.'
    )

    return false

  }

}