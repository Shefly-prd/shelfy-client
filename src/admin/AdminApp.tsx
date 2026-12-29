import { ReactNode, useCallback, useEffect, useState } from 'react'
import { ApiResponseError, getAdminStats, type AdminStats } from '../lib/api'
import { Toaster } from '../lib/toast'
import { AdminTeam } from './AdminTeam'

const LOGIN_URL = window.location.hostname === 'admin.shefly.store' ? 'https://account.shefly.store/login' : '/login'
const BUTTON = 'tap mt-4 inline-block rounded-[4px] bg-[#181818] px-4 py-2 text-xs font-semibold text-white hover:bg-[#363636]'

type State = { stats: AdminStats } | 'loading' | 'signed-out' | 'refused' | 'failed'

/** The platform admin page. The API decides who gets in; without that, this page has nothing to show. */
export default function AdminApp() {
  const [state, setState] = useState<State>('loading')

  const load = useCallback(async () => {
    setState('loading')
    try {
      setState({ stats: await getAdminStats() })
    } catch (err) {
      const status = err instanceof ApiResponseError ? err.status : 0
      setState(status === 401 ? 'signed-out' : status === 403 ? 'refused' : 'failed')
    }
  }, [])

  useEffect(() => {
    document.title = 'Shefly admin'
    void load()
  }, [load])

  return (
    <div className="min-h-dvh bg-[#f1f2f4] text-[#181818]">
      <header className="border-b border-gray-200 bg-white px-4 py-4 sm:px-8">
        <span className="text-[22px] font-bold tracking-[-0.04em]">
          Shefly<span className="text-[#1665d8]">.</span>
        </span>
        <span className="ml-2 text-xs font-medium text-gray-500">Admin</span>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-8">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Overview</h1>
        {state === 'loading' && <Message>Loading…</Message>}
        {state === 'signed-out' && (
          <Message>
            <p>Log in to your Shefly account, then come back to this page.</p>
            <a href={LOGIN_URL} className={BUTTON}>
              Log in to Shefly
            </a>
          </Message>
        )}
        {state === 'refused' && <Message>The Shefly account you’re logged in to isn’t an admin.</Message>}
        {state === 'failed' && (
          <Message>
            <p>We couldn’t load the numbers. Check your internet connection, then try again.</p>
            <button type="button" onClick={() => void load()} className={BUTTON}>
              Try again
            </button>
          </Message>
        )}
        {typeof state === 'object' && (
          <>
            <dl className="mt-5 grid gap-4 sm:grid-cols-2">
              <Stat label="Total sellers" value={state.stats.sellers} />
              <Stat label="Total stores" value={state.stats.stores} />
            </dl>
            {state.stats.is_owner && <AdminTeam />}
          </>
        )}
      </main>
      <Toaster />
    </div>
  )
}

function Message({ children }: { children: ReactNode }) {
  return (
    <div role="status" className="mt-4 text-sm text-neutral-600">
      {children}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-[10px] border border-gray-200 bg-white p-5">
      <dt className="text-sm text-gray-500">{label}</dt>
      <dd className="mt-1 text-4xl font-semibold tracking-[-0.03em]">{value.toLocaleString()}</dd>
    </div>
  )
}
