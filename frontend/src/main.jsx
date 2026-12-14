import { createRoot } from 'react-dom/client'

import { BrowserRouter } from 'react-router-dom'

import { Toaster } from 'react-hot-toast'

import App from './App'

import { AuthProvider } from './context/AuthContext'

import { YearProvider } from './context/YearContext'

import { ThemeProvider } from './context/ThemeContext'

import './styles/global.css'


createRoot(document.getElementById('root')).render(

  <BrowserRouter>

    <ThemeProvider>

      <AuthProvider>

        <YearProvider>

          <App />

          <Toaster

            position="top-center"

            toastOptions={{

              duration: 4000,

              style: {

                background: 'var(--surface)',

                color: 'var(--text-primary)',

                border: '1px solid var(--border)',

                borderRadius: '12px',

                fontSize: '14px',

                boxShadow: 'var(--shadow-md)',

              },

              success: {

                iconTheme: {

                  primary: '#218344',

                  secondary: '#ffffff',

                },

              },

              error: {

                iconTheme: {

                  primary: '#c43c3c',

                  secondary: '#ffffff',

                },

              },

            }}

          />

        </YearProvider>

      </AuthProvider>

    </ThemeProvider>

  </BrowserRouter>

)