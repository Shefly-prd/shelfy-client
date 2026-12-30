import { FormEvent, useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Eyebrow, FOCUS, PixelGlyph } from '../components/LandingParts'
import { PhoneInput } from '../components/PhoneInput'
import { joinWaitlist } from '../lib/api'
import { EMPTY_PHONE, toInternational } from '../lib/phone'
import { landingUrl, SUPPORT_URL } from '../lib/site'
import { slugifyStoreName } from '../lib/storeName'

const FIELD =
  'min-h-[58px] rounded-[6px] border border-gray-300 px-3.5 py-1.5 flex flex-col justify-center transition focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900'
const LABEL = 'text-xs leading-tight text-gray-600'
const INPUT = 'w-full min-w-0 bg-transparent p-0 text-sm text-gray-900 outline-none placeholder:text-gray-400'

/** What was typed or pasted, as a shop address: "https://Kora Shop.shefly.store" becomes "kora-shop". */
const toLink = (typed: string) =>
  typed
    .toLowerCase()
    .replace(/^\s*https?:\/\//, '')
    .replace(/\.shefly\.store.*$/, '')
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-/, '')
    .slice(0, 30)

export default function WaitlistPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState(EMPTY_PHONE)
  // The shop name typed on the landing page (/waitlist?name=…).
  const [link, setLink] = useState(() => toLink(slugifyStoreName(new URLSearchParams(window.location.search).get('name') ?? '')))
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const [joined, setJoined] = useState(false)
  const joinedTitle = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    const before = document.title
    document.title = 'Join the waitlist | Shefly'
    return () => {
      document.title = before
    }
  }, [])

  useEffect(() => {
    if (joined) joinedTitle.current?.focus()
  }, [joined])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (sending) return
    setSending(true)
    setError('')
    try {
      await joinWaitlist({
        name: name.trim(),
        email: email.trim(),
        phone: toInternational(phone),
        subdomain: link.replace(/-$/, '') || undefined,
      })
      setJoined(true)
    } catch (err) {
      // fetch throws a TypeError when it can't connect.
      setError(
        err instanceof Error && !(err instanceof TypeError)
          ? err.message
          : "We couldn't send this. Check your internet connection, then try again.",
      )
    } finally {
      setSending(false)
    }
  }

  return (
    <div className="sky relative flex min-h-dvh flex-col overflow-hidden text-[#181818]">
      <PixelGlyph name="cloud" className="absolute left-[7%] top-[38%] hidden w-32 text-white/80 lg:block" />
      <PixelGlyph name="cloud" className="absolute right-[6%] top-[26%] hidden w-24 text-white/70 lg:block" />
      <PixelGlyph name="cloud" className="absolute -right-10 top-[72%] hidden w-48 text-white/80 lg:block" />

      <header className="relative px-4 pt-4 sm:px-8 sm:pt-6">
        <Link to={landingUrl()} className={`tap inline-flex items-center rounded-[4px] text-[22px] font-bold tracking-[-0.04em] ${FOCUS}`}>
          Shefly<span className="text-[#1665d8]">.</span>
        </Link>
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-10">
        {joined ? (
          <div className="max-w-md text-center">
            <PixelGlyph name="bag" className="mx-auto h-10 w-10" />
            <h1
              ref={joinedTitle}
              tabIndex={-1}
              className="mt-6 text-balance text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] outline-none sm:text-[48px]"
            >
              You’re on the list
            </h1>
            <p className="mt-4 text-balance text-base leading-[1.45] tracking-[-0.01em] sm:text-lg">
              Thanks for joining. We’ll contact you by email or WhatsApp.
            </p>
            <Link
              to={landingUrl()}
              className={`mt-8 inline-flex h-12 items-center rounded-[4px] bg-[#181818] px-7 text-[15px] text-white transition-colors hover:bg-[#363636] ${FOCUS}`}
            >
              See what Shefly does
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-8 max-w-[560px] text-center">
              <Eyebrow>waitlist</Eyebrow>
              <h1 className="mt-3 text-balance text-[36px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[48px]">
                Your own shop online
              </h1>
              <p className="mx-auto mt-4 max-w-[46ch] text-balance text-base leading-[1.45] tracking-[-0.01em] sm:text-lg">
                Sell products, downloads and services from one link, and take orders on WhatsApp. Join the waitlist and
                tell us the link you want.
              </p>
            </div>

            <form
              onSubmit={handleSubmit}
              aria-label="Join the waitlist"
              className="w-full max-w-[420px] space-y-3 rounded-[14px] bg-white p-5 shadow-[0_24px_40px_-16px_rgba(24,24,24,0.3)] ring-8 ring-white/40 sm:p-7"
            >
              <div className={FIELD}>
                <label htmlFor="waitlist-name" className={LABEL}>
                  Name
                </label>
                <input
                  id="waitlist-name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ada Obi"
                  required
                  pattern=".*\S.*"
                  title="Enter your name"
                  maxLength={80}
                  autoComplete="name"
                  className={INPUT}
                />
              </div>

              <div className={FIELD}>
                <label htmlFor="waitlist-email" className={LABEL}>
                  Email
                </label>
                <input
                  id="waitlist-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  maxLength={254}
                  autoComplete="email"
                  className={INPUT}
                />
              </div>

              <div className={FIELD}>
                <label htmlFor="waitlist-phone" className={LABEL}>
                  WhatsApp number
                </label>
                <PhoneInput id="waitlist-phone" value={phone} onChange={setPhone} required />
              </div>

              <div className={FIELD}>
                <label htmlFor="waitlist-link" className={LABEL}>
                  Your Shefly link (optional)
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="waitlist-link"
                    value={link}
                    onChange={(e) => setLink(toLink(e.target.value))}
                    placeholder="yourshop"
                    pattern="[a-z0-9\-]{3,}"
                    title="Use at least 3 letters or numbers"
                    autoComplete="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    className={INPUT}
                  />
                  <span className="shrink-0 text-sm text-gray-600">.shefly.store</span>
                </div>
              </div>

              {error && (
                <p role="alert" className="text-sm leading-snug text-red-700">
                  {error}
                </p>
              )}

              <button
                type="submit"
                disabled={sending}
                className={`h-12 w-full rounded-[4px] bg-[#181818] text-[15px] font-medium text-white transition hover:bg-[#363636] disabled:opacity-60 ${FOCUS}`}
              >
                {sending ? 'Joining…' : 'Join the waitlist'}
              </button>

              <p className="text-center text-xs leading-relaxed text-gray-600">
                We’ll use your details to contact you about Shefly. See our{' '}
                <Link to={landingUrl('/privacy')} className="underline underline-offset-2 hover:no-underline">
                  Privacy Policy
                </Link>
                .
              </p>
            </form>
          </>
        )}
      </main>

      <footer className="relative px-4 pb-6 text-center text-xs">
        <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="inline-block px-3 py-2 hover:underline">
          Need help?
        </a>
      </footer>
    </div>
  )
}
