import { FormEvent, useCallback, useEffect, useRef, useState } from 'react'
import { GoogleIcon } from '../components/AuthShell'
import { createSession } from '../lib/api'
import { completeEmailSignInLink, getStoredSignInEmail, isEmailSignInLink, sendEmailSignInLink, signInWithGoogle } from '../lib/firebase'
import { toast } from '../lib/toast'
import { ADMIN_PATH } from './host'

/** Same look as the seller login. Signing in here creates no shop. */
export function AdminLogin({ onSignedIn }: { onSignedIn: () => void }) {
  const [email, setEmail] = useState(getStoredSignInEmail)
  const [busy, setBusy] = useState(false)
  const [fromLink, setFromLink] = useState(() => isEmailSignInLink())
  const linkHandledRef = useRef(false)

  const signIn = useCallback(
    async (identify: () => Promise<{ idToken: string; name: string | null }>) => {
      setBusy(true)
      try {
        const { idToken, name } = await identify()
        await createSession(idToken, name || undefined)
        onSignedIn()
      } catch (err) {
        toast.error(err instanceof Error ? err.message : 'We couldn’t log you in. Please try again.')
      } finally {
        setBusy(false)
      }
    },
    [onSignedIn],
  )

  const finishLink = useCallback(
    (address: string) =>
      signIn(async () => {
        const link = window.location.href
        try {
          return await completeEmailSignInLink(address, link)
        } finally {
          // The link works once, so take it out of the address either way.
          window.history.replaceState(null, '', ADMIN_PATH)
          setFromLink(false)
        }
      }),
    [signIn],
  )

  // Opened from the emailed link, in the browser that asked for it.
  useEffect(() => {
    const address = getStoredSignInEmail()
    if (!fromLink || !address || linkHandledRef.current) return
    linkHandledRef.current = true
    void finishLink(address)
  }, [fromLink, finishLink])

  const handleEmail = async (event: FormEvent) => {
    event.preventDefault()
    if (fromLink) return void finishLink(email)
    setBusy(true)
    try {
      await sendEmailSignInLink(email, ADMIN_PATH)
      toast.success('Check your inbox for the login link.', 12000)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'We couldn’t send the link. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="sky flex min-h-dvh flex-col text-[#181818]">
      <header className="px-4 pt-4 sm:px-8 sm:pt-6">
        <span className="text-[22px] font-bold tracking-[-0.04em]">
          Shefly<span className="text-[#1665d8]">.</span>
        </span>
      </header>
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-10">
        <h1 className="text-center text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[40px]">Shefly admin</h1>
        <p className="mb-6 mt-3 text-center text-base tracking-[-0.01em] text-[#4d4d4d]">Log in with your admin email.</p>

        <section aria-label="Log in" className="w-full max-w-[400px] rounded-[14px] bg-white p-5 shadow-[0_24px_40px_-16px_rgba(24,24,24,0.3)] ring-8 ring-white/40 sm:p-7">
          <form onSubmit={handleEmail}>
            <div className="flex min-h-[54px] flex-col justify-center rounded-[6px] border border-gray-300 px-3.5 py-1.5 transition focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900">
              <label htmlFor="admin-email" className="text-[11px] leading-tight text-gray-500">
                Email
              </label>
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
                className="w-full bg-transparent p-0 text-sm leading-tight text-gray-900 outline-none placeholder:text-gray-400"
              />
            </div>
            <p className="mt-2.5 text-[11px] leading-relaxed text-gray-500">
              {fromLink ? 'Confirm the email address you asked for the link with.' : 'We’ll email you a link to log in. No password needed.'}
            </p>
            <button
              type="submit"
              disabled={busy}
              className="mt-4 h-11 w-full rounded-[4px] bg-[#181818] text-sm font-medium text-white transition hover:bg-[#363636] active:scale-[0.99] disabled:opacity-60"
            >
              {busy ? 'Please wait…' : fromLink ? 'Confirm and log in' : 'Continue with email'}
            </button>
          </form>
          <div className="my-4 text-center text-xs text-gray-500">or</div>
          <button
            type="button"
            onClick={() => void signIn(signInWithGoogle)}
            disabled={busy}
            className="flex h-11 w-full items-center justify-center gap-2 rounded-[6px] border border-gray-200 bg-gray-50/80 text-xs font-medium text-gray-700 transition hover:border-gray-300 hover:bg-gray-100 active:scale-[0.98] disabled:opacity-50"
          >
            <GoogleIcon />
            Continue with Google
          </button>
        </section>
      </main>
    </div>
  )
}
