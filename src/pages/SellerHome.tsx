import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { LoadFailed } from '../components/LoadFailed'
import { ApiResponseError, getCurrentUser } from '../lib/api'

/** The seller app's front door: the dashboard if signed in, otherwise sign-in. */
export default function SellerHome() {
  const [next, setNext] = useState('')
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    setFailed(false)
    getCurrentUser()
      .then((me) => setNext(me.stores.length > 0 ? '/dashboard' : '/claim-domain'))
      .catch((err) => {
        if (err instanceof ApiResponseError && err.status === 401) setNext('/login')
        else setFailed(true)
      })
  }, [attempt])

  if (next) return <Navigate to={next} replace />
  if (failed) return <LoadFailed onRetry={() => setAttempt((n) => n + 1)} />
  return (
    <div role="status" className="min-h-dvh bg-[#f1f2f4]">
      <span className="sr-only">Loading</span>
    </div>
  )
}
