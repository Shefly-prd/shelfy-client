import { useEffect, useState } from 'react'
import { getOrderDownloads, OrderDownload } from '../lib/api'
import { PRIMARY_BUTTON } from './ui'

/** The download links of an order that has just been paid. Nothing if it has none. */
export function PaidDownloads({ subdomain, reference, token }: { subdomain: string | null; reference: string; token: string }) {
  const [downloads, setDownloads] = useState<OrderDownload[]>([])
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    getOrderDownloads(subdomain, reference, token)
      .then((res) => !cancelled && setDownloads(res.downloads))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [subdomain, reference, token, attempt])

  if (failed) {
    return (
      <p className="mt-2 text-xs" role="alert">
        We couldn’t check for downloads.{' '}
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className="tap font-semibold underline underline-offset-2">
          Try again
        </button>
      </p>
    )
  }
  if (downloads.length === 0) return null
  return (
    <div className="mt-3 space-y-2">
      {downloads.map((item, idx) => (
        <a
          key={idx}
          href={item.url}
          target="_blank"
          rel="noopener noreferrer"
          className={`${PRIMARY_BUTTON} tap w-full px-4 py-2.5 text-sm`}
        >
          <span className="min-w-0 truncate">Download {item.name}</span>
        </a>
      ))}
      <p className="text-xs text-gray-600">We’ve also emailed you {downloads.length === 1 ? 'this link' : 'these links'}.</p>
    </div>
  )
}
