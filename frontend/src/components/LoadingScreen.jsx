import { Wallet } from 'lucide-react'

import Footer from './Footer'

export default function LoadingScreen({

  message = 'Loading NPGC Finance...',

  fullScreen = true,

}) {

  return (

    <div

      role="status"

      aria-live="polite"

      style={{

        minHeight: fullScreen ? '100dvh' : '220px',

        display: 'flex',

        flexDirection: 'column',

        alignItems: 'center',

        justifyContent: 'center',

        background: 'var(--background)',

        padding: '24px',

        textAlign: 'center',

        position: 'relative',

        gap: '18px',

      }}

    >

      {fullScreen && (

        <>

          <div

            style={{

              width: '84px',

              height: '84px',

              borderRadius: '24px',

              background: 'var(--gradient-primary)',

              display: 'flex',

              alignItems: 'center',

              justifyContent: 'center',

              boxShadow: 'var(--shadow-lg)',

              border: '2px solid var(--gold)',

            }}

          >

            <Wallet

              size={40}

              color="#f4cf65"

              strokeWidth={1.8}

              aria-hidden="true"

            />

          </div>

          <div>

            <h1

              style={{

                fontSize: '28px',

                fontWeight: 800,

                color: 'var(--text-primary)',

              }}

            >

              NPGC Finance

            </h1>

            <p

              style={{

                fontSize: '13px',

                color: 'var(--text-secondary)',

                marginTop: '5px',

              }}

            >

              Nagarampalem Ganesh Committee

            </p>

          </div>

        </>

      )}

      <div

        className="loading-spinner"

        aria-hidden="true"

      />

      <p

        style={{

          color: 'var(--text-secondary)',

          fontSize: '13px',

          fontWeight: 500,

        }}

      >

        {message}

      </p>

      {fullScreen && <Footer />}

    </div>

  )

}