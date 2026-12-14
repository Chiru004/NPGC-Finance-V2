import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from 'react'

import api from '../services/api'

import { useAuth } from './AuthContext'

const YearContext = createContext(null)

const STORAGE_KEY = 'npgc:selectedYear'

export function YearProvider({ children }) {

  const { isAuthenticated } = useAuth()

  const [years, setYears] = useState([])

  const [selectedYear, setSelectedYear] =
    useState(null)

  const [loading, setLoading] = useState(true)

  const [yearError, setYearError] = useState(null)

  // Retrieve all festival years from Spring Boot

  const loadYears = useCallback(async () => {

    if (!isAuthenticated) {
      return
    }

    setLoading(true)

    setYearError(null)

    try {

      const response = await api.get('/years')

      const availableYears = Array.isArray(response.data)
        ? response.data
        : []

      const sortedYears = [...availableYears].sort(
        (a, b) => Number(b.year) - Number(a.year)
      )

      setYears(sortedYears)

      if (sortedYears.length === 0) {

        setSelectedYear(null)

        return

      }

      // Restore the previously selected year

      const savedYear = Number(
        localStorage.getItem(STORAGE_KEY)
      )

      const savedYearExists = sortedYears.some(
        (item) => Number(item.year) === savedYear
      )

      if (savedYearExists) {

        setSelectedYear(savedYear)

      } else {

        // Prefer the latest active festival year

        const latestActiveYear = sortedYears.find(
          (item) => item.active === true
        )

        const defaultYear = Number(
          latestActiveYear?.year || sortedYears[0].year
        )

        setSelectedYear(defaultYear)

        localStorage.setItem(
          STORAGE_KEY,
          String(defaultYear)
        )

      }

    } catch (error) {

      setYears([])

      setSelectedYear(null)

      setYearError(
        'Unable to load festival years. Please try again.'
      )

      console.error(
        'Failed to load festival years:',
        error.message
      )

    } finally {

      setLoading(false)

    }

  }, [isAuthenticated])

  // Load years after successful authentication

  useEffect(() => {

    if (isAuthenticated) {

      loadYears()

    } else {

      setYears([])

      setSelectedYear(null)

      setYearError(null)

      setLoading(false)

    }

  }, [isAuthenticated, loadYears])

  // Change the selected festival year

  const changeYear = (year) => {

    const numericYear = Number(year)

    const exists = years.some(
      (item) => Number(item.year) === numericYear
    )

    if (!exists) {

      return false

    }

    setSelectedYear(numericYear)

    localStorage.setItem(
      STORAGE_KEY,
      String(numericYear)
    )

    return true

  }

  // Retrieve selected year information

  const currentYear = years.find(
    (item) => Number(item.year) === selectedYear
  ) || null

  // Inactive years remain available for viewing reports

  const isYearActive =
    currentYear?.active === true

  const value = {

    years,

    selectedYear,

    currentYear,

    isYearActive,

    loading,

    yearError,

    changeYear,

    refreshYears: loadYears,

  }

  return (

    <YearContext.Provider value={value}>

      {children}

    </YearContext.Provider>

  )

}

// Custom hook for accessing festival year selection

export function useYear() {

  const context = useContext(YearContext)

  if (!context) {

    throw new Error(
      'useYear must be used within YearProvider'
    )

  }

  return context

}

export default YearContext