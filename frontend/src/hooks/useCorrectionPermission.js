import { useEffect, useState } from 'react'

import { useAuth } from '../context/AuthContext'

import {
  checkCorrectionPermission,
} from '../services/correctionService'

export default function useCorrectionPermission() {

  const { user } = useAuth()

  const [permission, setPermission] = useState(null)

  useEffect(() => {

    let cancelled = false

    setPermission(null)

    if (user?.username) {

      checkCorrectionPermission().then(allowed => {

        if (!cancelled) {

          setPermission({
            username: user.username,
            allowed,
          })

        }

      })

    }

    return () => {
      cancelled = true
    }

  }, [user?.username])

  return (
    permission?.username === user?.username &&
    permission?.allowed === true
  )

}