import { useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { getCurrentUser } from '../lib/api'

/** The seller app's front door: the dashboard if signed in, otherwise sign-in. */
export default function SellerHome() {
  const [next, setNext] = useState('')

  useEffect(() => {
    getCurrentUser()
      .then((me) => setNext(me.stores.length > 0 ? '/dashboard' : '/claim-domain'))
      .catch(() => setNext('/login'))
  }, [])

  if (next) return <Navigate to={next} replace />
  return (
    <div role="status" className="min-h-dvh bg-[#f1f2f4]">
      <span className="sr-only">Loading</span>
    </div>
  )
}
