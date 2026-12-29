import { useState } from 'react'
import type { LastStore } from '../lib/lastSignIn'
import { initialOf } from './StoreLogo'

/** Under the login form after logging out: the store they had open. */
export function RecentStore({ store }: { store: LastStore }) {
  const [logoFailed, setLogoFailed] = useState(false)

  return (
    <div className="mt-7 flex items-center gap-3 rounded-[14px] bg-white px-4 py-3 ring-8 ring-white/40 shadow-[0_24px_40px_-16px_rgba(24,24,24,0.3)]">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] bg-gray-50">
        {store.logo_url && !logoFailed ? (
          <img src={store.logo_url} alt="" onError={() => setLogoFailed(true)} className="h-full w-full object-contain" />
        ) : (
          <span aria-hidden="true" className="flex h-full w-full items-center justify-center bg-[#181818] text-sm font-bold text-white">
            {initialOf(store.name)}
          </span>
        )}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] leading-tight text-gray-500">{store.url.replace(/^https?:\/\//, '').replace(/\/$/, '')}</p>
        <p className="truncate text-sm font-medium leading-tight text-gray-900">{store.name}</p>
      </div>
    </div>
  )
}
