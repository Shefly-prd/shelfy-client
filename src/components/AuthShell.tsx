import { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import type { PhoneValue } from '../lib/phone'
import { PhoneInput } from './PhoneInput'
import { Select } from './Select'

export const COUNTRIES = [
  { value: 'NG', label: 'Nigeria' },
  { value: 'GH', label: 'Ghana' },
  { value: 'KE', label: 'Kenya' },
  { value: 'ZA', label: 'South Africa' },
  { value: 'GB', label: 'United Kingdom' },
  { value: 'US', label: 'United States' },
  { value: 'CA', label: 'Canada' },
]

interface AuthShellProps {
  title: string
  subtitle: string
  countryCode: string
  onCountryChange: (code: string) => void
  onGoogle: () => void
  onApple: () => void
  loading: boolean
  hideProviders?: boolean
  onBack?: () => void
  footerPrompt?: ReactNode
  children: ReactNode
}

export function AuthShell({
  title,
  subtitle,
  countryCode,
  onCountryChange,
  onGoogle,
  onApple,
  loading,
  hideProviders = false,
  onBack,
  footerPrompt,
  children,
}: AuthShellProps) {
  return (
    <div
      className="min-h-dvh flex flex-col justify-between text-white relative overflow-hidden"
      style={{
        backgroundColor: '#07111f',
        backgroundImage:
          'linear-gradient(135deg, #07111f 0%, #0b2340 52%, #111a3a 100%)',
      }}
    >
      {/* Top bar: brand + region selector */}
      <header className="w-full px-4 pt-4 sm:px-8 sm:pt-6 flex items-center justify-between">
        <Link
          to="/"
          className="text-xl font-bold tracking-tight text-white hover:opacity-90 transition-opacity"
        >
          Shefly<span className="text-[#2563eb]">.</span>
        </Link>

        <Select
          label="Country or region"
          value={countryCode}
          options={COUNTRIES}
          onChange={onCountryChange}
          className="tap rounded-full border border-white/20 bg-white/[0.03] hover:bg-white/[0.08] py-1.5 pl-4 pr-3 text-xs text-zinc-200"
        />
      </header>

      {/* Center hero + card */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="text-center mb-6 max-w-md">
          <h1 className="text-[26px] sm:text-[28px] font-semibold tracking-tight text-white leading-tight">
            {title}
          </h1>
          <p className="mt-1.5 text-sm text-zinc-400">{subtitle}</p>
        </div>

        <div className="relative w-full max-w-[400px]">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label="Go back"
              className="mb-3 sm:mb-0 sm:absolute sm:-left-14 sm:top-2 tap inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/10 hover:bg-white/20 text-zinc-200 transition active:scale-95"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m0 0 6 6m-6-6 6-6" />
              </svg>
            </button>
          )}

          <section
            aria-label={title}
            className="w-full bg-white text-gray-900 rounded-[28px] p-5 sm:p-7 shadow-[0_24px_60px_rgba(2,12,30,0.48)]"
          >
          {children}

          {!hideProviders && (
            <>
              <div className="my-4 text-center text-xs text-gray-400">or</div>

              {/* Google & Apple provider buttons */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onGoogle}
                  disabled={loading}
                  aria-label="Continue with Google"
                  className="h-11 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-gray-100 hover:border-gray-300 flex items-center justify-center gap-2 text-xs font-medium text-gray-700 transition active:scale-[0.98] disabled:opacity-50"
                >
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09Z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23Z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
                    />
                  </svg>
                  <span>Google</span>
                </button>

                <button
                  type="button"
                  onClick={onApple}
                  disabled={loading}
                  aria-label="Continue with Apple"
                  className="h-11 rounded-xl border border-gray-200 bg-gray-50/80 hover:bg-gray-100 hover:border-gray-300 flex items-center justify-center gap-2 text-xs font-medium text-gray-900 transition active:scale-[0.98] disabled:opacity-50"
                >
                  <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                    <path d="M16.365 1.43c0 1.14-.493 2.27-1.177 3.08-.744.9-1.99 1.57-2.987 1.57-.12 0-.23-.02-.3-.03-.01-.06-.04-.22-.04-.39 0-1.15.572-2.27 1.206-2.98.804-.94 2.142-1.64 3.248-1.68.03.13.05.28.05.43Zm4.565 15.71c-.03.07-.463 1.58-1.518 3.12-.945 1.34-1.94 2.71-3.43 2.71-1.517 0-1.9-.88-3.63-.88-1.698 0-2.302.91-3.67.91-1.377 0-2.332-1.26-3.428-2.8-1.287-1.82-2.323-4.63-2.323-7.28 0-4.28 2.797-6.55 5.552-6.55 1.448 0 2.675.95 3.6.95.865 0 2.222-1.01 3.902-1.01.613 0 2.886.06 4.374 2.19-.13.09-2.383 1.37-2.383 4.19 0 3.26 2.854 4.42 2.955 4.45Z" />
                  </svg>
                  <span>Apple</span>
                </button>
              </div>
            </>
          )}

          {footerPrompt && <p className="mt-5 text-center text-xs text-gray-600">{footerPrompt}</p>}
          </section>
        </div>
      </main>

      {/* Bottom legal footer */}
      <footer className="w-full px-4 pb-6 pt-4 text-center">
        <div className="text-xs text-zinc-400">
          <a href="/#how-it-works" className="inline-block px-3 py-2 hover:text-white transition-colors">
            Need Help?
          </a>
        </div>
        <p className="mt-2 text-[11px] text-zinc-500">
          By continuing, you agree to Shefly&apos;s{' '}
          <a href="/#features" className="text-zinc-300 hover:text-white underline underline-offset-2">
            Terms
          </a>{' '}
          and{' '}
          <a href="/#features" className="text-zinc-300 hover:text-white underline underline-offset-2">
            Privacy Policy
          </a>
          , and to receive account updates from Shefly.
        </p>
      </footer>
    </div>
  )
}

interface EmailMagicLinkFormProps {
  email: string
  onEmailChange: (value: string) => void
  loading: boolean
  submitLabel: string
  helperText: string
  onSubmit: (e: FormEvent) => void
}

export function EmailMagicLinkForm({
  email,
  onEmailChange,
  loading,
  submitLabel,
  helperText,
  onSubmit,
}: EmailMagicLinkFormProps) {
  return (
    <form onSubmit={onSubmit}>
      <div className="min-h-[54px] py-1.5 rounded-xl border border-gray-300 px-3.5 flex flex-col justify-center focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
        <label htmlFor="auth-email" className="text-[11px] text-gray-500 leading-tight">
          Email address
        </label>
        <input
          id="auth-email"
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          placeholder="you@example.com"
          required
          autoComplete="email"
          className="w-full text-sm text-gray-900 placeholder:text-gray-400 bg-transparent outline-none p-0 leading-tight"
        />
      </div>

      <p className="mt-2.5 text-[11px] leading-relaxed text-gray-500">{helperText}</p>

      <button
        type="submit"
        disabled={loading}
        className="mt-4 w-full h-11 rounded-full bg-[#111111] hover:bg-black text-white text-sm font-medium transition active:scale-[0.99] disabled:opacity-60"
      >
        {loading ? 'Working…' : submitLabel}
      </button>
    </form>
  )
}

interface SubdomainClaimFormProps {
  storeName: string
  onStoreNameChange: (value: string) => void
  subdomain: string
  onSubdomainChange: (value: string) => void
  phone: PhoneValue
  onPhoneChange: (value: PhoneValue) => void
  availability: 'checking' | 'available' | 'unavailable' | null
  availabilityReason?: string
  loading: boolean
  onSubmit: (e: FormEvent) => void
}

export function SubdomainClaimForm({
  storeName,
  onStoreNameChange,
  subdomain,
  onSubdomainChange,
  phone,
  onPhoneChange,
  availability,
  availabilityReason,
  loading,
  onSubmit,
}: SubdomainClaimFormProps) {
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="min-h-[54px] py-1.5 rounded-xl border border-gray-300 px-3.5 flex flex-col justify-center focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
        <label htmlFor="store-name" className="text-[11px] text-gray-500 leading-tight">
          Store name
        </label>
        <input
          id="store-name"
          type="text"
          value={storeName}
          onChange={(e) => onStoreNameChange(e.target.value)}
          placeholder="Kora Shop"
          required
          maxLength={80}
          className="w-full text-sm text-gray-900 placeholder:text-gray-400 bg-transparent outline-none p-0 leading-tight"
        />
      </div>

      <div>
        <div className="min-h-[54px] py-1.5 rounded-xl border border-gray-300 px-3.5 flex items-center gap-2 focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <label htmlFor="store-subdomain" className="text-[11px] text-gray-500 leading-tight">
              Storefront address
            </label>
            <input
              id="store-subdomain"
              type="text"
              value={subdomain}
              onChange={(e) => onSubdomainChange(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))}
              placeholder="kora"
              required
              minLength={3}
              maxLength={63}
              className="w-full text-sm text-gray-900 placeholder:text-gray-400 bg-transparent outline-none p-0 leading-tight"
            />
          </div>
          <span className="shrink-0 text-xs font-medium text-gray-500">.shefly.store</span>
        </div>

        {availability === 'checking' && (
          <p className="mt-1.5 text-[11px] text-gray-500">Checking availability...</p>
        )}
        {availability === 'available' && (
          <p className="mt-1.5 text-[11px] text-emerald-700 font-medium">
            {subdomain}.shefly.store is available
          </p>
        )}
        {availability === 'unavailable' && (
          <p className="mt-1.5 text-[11px] text-red-600">
            {availabilityReason || 'This subdomain is not available'}
          </p>
        )}
      </div>

      <div className="min-h-[54px] py-1.5 rounded-xl border border-gray-300 px-3.5 flex flex-col justify-center focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
        <label htmlFor="store-phone" className="text-[11px] text-gray-500 leading-tight">
          Contact phone number (optional)
        </label>
        <PhoneInput id="store-phone" value={phone} onChange={onPhoneChange} />
      </div>

      <button
        type="submit"
        disabled={loading || availability === 'unavailable' || availability === 'checking'}
        className="w-full h-11 rounded-full bg-[#111111] hover:bg-black text-white text-sm font-medium transition active:scale-[0.99] disabled:opacity-60"
      >
        {loading ? 'Creating storefront…' : 'Create storefront'}
      </button>
    </form>
  )
}
