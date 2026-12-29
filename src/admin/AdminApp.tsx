import { useCallback, useEffect, useState } from 'react'
import { PageNotice } from '../components/PageNotice'
import { StatCard } from '../components/StatCard'
import { ApiResponseError, logoutUser } from '../lib/api'
import { auth, isEmailSignInLink, signOutUser } from '../lib/firebase'
import { toast, Toaster } from '../lib/toast'
import { AdminLogin } from './AdminLogin'
import { AdminNavItem, AdminSection, AdminSidebar } from './AdminSidebar'
import { AdminTeam } from './AdminTeam'
import { getAdminStats, type AdminStats } from './api'

const OVERVIEW: AdminNavItem = { id: 'overview', label: 'Overview', icon: 'home' }
const ADMINS: AdminNavItem = { id: 'admins', label: 'Admins', icon: 'group' }

type State = { stats: AdminStats } | 'loading' | 'signed-out' | 'refused' | 'failed'

/** The platform admin page. The API decides who gets in; without that, this page has nothing to show. */
export default function AdminApp() {
  const [state, setState] = useState<State>('loading')
  const [section, setSection] = useState<AdminSection>('overview')
  const [navOpen, setNavOpen] = useState(false)
  const [loggingOut, setLoggingOut] = useState(false)

  const load = useCallback(async () => {
    setState('loading')
    try {
      // Being logged in on account.shefly.store isn't enough: ask for a login here too.
      await auth.authStateReady()
      if (!auth.currentUser || isEmailSignInLink()) return setState('signed-out')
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

  const closeNav = useCallback(() => setNavOpen(false), [])

  const handleLogout = async () => {
    setLoggingOut(true)
    try {
      await logoutUser()
      await signOutUser()
      setSection('overview')
      closeNav()
      setState('signed-out')
    } catch {
      toast.error('We couldn’t log you out. Check your internet connection, then try again.')
    } finally {
      setLoggingOut(false)
    }
  }

  if (state === 'signed-out') {
    return (
      <>
        <AdminLogin onSignedIn={load} />
        <Toaster />
      </>
    )
  }

  if (typeof state === 'string') {
    return (
      <div className="flex min-h-dvh items-center justify-center bg-[#f9f9f9] p-4 text-[#181818]">
        {state === 'loading' ? (
          <p role="status" className="text-sm text-[#626262]">Loading the admin page…</p>
        ) : (
          <div role="status" className="w-full max-w-md">
            {state === 'refused' && (
              <PageNotice title="You don’t have access" action={loggingOut ? 'Logging out…' : 'Log out'} onAction={() => void handleLogout()}>
                This account isn’t a Shefly admin. Ask the owner to invite you, or log out and use another email.
              </PageNotice>
            )}
            {state === 'failed' && (
              <PageNotice title="We couldn’t load the admin page" action="Try again" onAction={() => void load()}>
                Check your internet connection, then try again.
              </PageNotice>
            )}
          </div>
        )}
        <Toaster />
      </div>
    )
  }

  const { stats } = state
  const items = stats.is_owner ? [OVERVIEW, ADMINS] : [OVERVIEW]

  return (
    <div className="flex h-dvh overflow-hidden bg-[#f9f9f9] text-[#181818]">
      <AdminSidebar
        items={items}
        section={section}
        onSelect={(next) => {
          setSection(next)
          closeNav()
        }}
        role={stats.is_owner ? 'Owner' : 'Admin'}
        open={navOpen}
        onClose={closeNav}
        loggingOut={loggingOut}
        onLogout={() => void handleLogout()}
      />

      <div className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="z-20 flex h-16 shrink-0 items-center gap-3 border-b border-[#e9e9e9] bg-[#f9f9f9] px-4 sm:px-6">
          <button
            type="button"
            onClick={() => setNavOpen(true)}
            aria-label="Open navigation"
            className="tap inline-flex h-9 w-9 items-center justify-center rounded-[4px] border border-[#e9e9e9] text-neutral-700 lg:hidden"
          >
            <span className="material-symbols-rounded text-[20px]" aria-hidden="true">menu</span>
          </button>
          <span className="truncate text-sm font-semibold text-neutral-900">{section === 'admins' ? ADMINS.label : OVERVIEW.label}</span>
        </header>

        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          {section === 'overview' && (
            <div className="mx-auto max-w-5xl space-y-6">
              <div className="sky overflow-hidden rounded-[10px] border border-[#e9e9e9] px-5 pb-9 pt-10 sm:px-8 sm:pb-12 sm:pt-14">
                <h1 className="text-[28px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[36px]">Welcome, admin</h1>
                <p className="mt-2.5 text-sm tracking-[-0.01em] sm:text-base">See how many sellers and stores are on Shefly.</p>
              </div>
              <div className="grid grid-cols-1 border-l border-t border-[#e9e9e9] sm:grid-cols-2">
                <StatCard glyph="globe" color="text-[#1665d8]" label="Total sellers" value={stats.sellers.toLocaleString()} />
                <StatCard glyph="bag" color="text-[#5fbf74]" label="Total stores" value={stats.stores.toLocaleString()} />
              </div>
            </div>
          )}
          {section === 'admins' && stats.is_owner && <AdminTeam />}
        </main>
      </div>
      <Toaster />
    </div>
  )
}
