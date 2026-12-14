import {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react'

const ThemeContext = createContext(null)

const STORAGE_KEY = 'npgc:theme'

// Restore previously selected theme

const getInitialTheme = () => {

  try {

    const savedTheme =
      localStorage.getItem(STORAGE_KEY)

    if (
      savedTheme === 'light' ||
      savedTheme === 'dark'
    ) {

      return savedTheme

    }

  } catch {

    // Use light mode if storage is unavailable

  }

  return 'light'

}

export function ThemeProvider({ children }) {

  const [theme, setTheme] =
    useState(getInitialTheme)

  // Apply theme to the entire website

  useEffect(() => {

    document.documentElement.setAttribute(
      'data-theme',
      theme
    )

    try {

      localStorage.setItem(
        STORAGE_KEY,
        theme
      )

    } catch {

      // Theme still works without persistent storage

    }

  }, [theme])

  // Switch between light and dark mode

  const toggleTheme = () => {

    setTheme(previousTheme =>
      previousTheme === 'light'
        ? 'dark'
        : 'light'
    )

  }

  // Select a specific theme

  const changeTheme = (newTheme) => {

    if (
      newTheme === 'light' ||
      newTheme === 'dark'
    ) {

      setTheme(newTheme)

    }

  }

  const value = {

    theme,

    isDarkMode: theme === 'dark',

    toggleTheme,

    changeTheme,

  }

  return (

    <ThemeContext.Provider value={value}>

      {children}

    </ThemeContext.Provider>

  )

}

// Custom hook for accessing the current theme

export function useTheme() {

  const context = useContext(ThemeContext)

  if (!context) {

    throw new Error(
      'useTheme must be used within ThemeProvider'
    )

  }

  return context

}

export default ThemeContext