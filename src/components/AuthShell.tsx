import { FormEvent, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useT } from 'quick-translate-sdk/react'
import type { PhoneValue } from '../lib/phone'
import { landingUrl, SUPPORT_URL } from '../lib/site'
import { AuthLanguageSelector } from './AuthLanguage'
import { PhoneInput } from './PhoneInput'

export function GoogleIcon() {
  return (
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
  )
}

/** Inside the sign-in button used last time. */
function RecentBadge({ className }: { className: string }) {
  const t = useT()
  return <span className={`shrink-0 rounded-[4px] px-1.5 py-0.5 text-[10px] font-medium leading-tight ${className}`}>{t('recent.title')}</span>
}

interface AuthShellProps {
  title: string
  subtitle: string
  onGoogle: () => void
  loading: boolean
  hideProviders?: boolean
  onBack?: () => void
  footerPrompt?: ReactNode
  /** Google was used last time. */
  recentGoogle?: boolean
  /** Shown under the card. */
  below?: ReactNode
  children: ReactNode
}

export function AuthShell({
  title,
  subtitle,
  onGoogle,
  loading,
  hideProviders = false,
  onBack,
  footerPrompt,
  recentGoogle = false,
  below,
  children,
}: AuthShellProps) {
  const t = useT()
  return (
    <div
      className="sky min-h-dvh flex flex-col justify-between text-[#181818] relative overflow-hidden"
    >
      {/* Top bar: brand + language selector */}
      <header className="w-full px-4 pt-4 sm:px-8 sm:pt-6 flex items-center justify-between">
        <Link
          to={landingUrl()}
          className="text-[22px] font-bold tracking-[-0.04em] hover:opacity-80 transition-opacity"
        >
          Shefly<span className="text-[#1665d8]">.</span>
        </Link>

        <AuthLanguageSelector />
      </header>

      {/* Center hero + card */}
      <main className="flex-1 flex flex-col items-center justify-center px-4 py-10">
        <div className="text-center mb-6 max-w-md">
          <h1 className="text-[32px] sm:text-[40px] font-semibold tracking-[-0.03em] leading-[1.1]">
            {title}
          </h1>
          <p className="mt-3 text-base tracking-[-0.01em] text-[#4d4d4d]">{subtitle}</p>
        </div>

        <div className="relative w-full max-w-[400px]">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              aria-label={t('auth.back')}
              className="mb-3 sm:mb-0 sm:absolute sm:-left-14 sm:top-2 tap inline-flex h-9 w-9 items-center justify-center rounded-[4px] bg-white hover:bg-[#f1f1f1] text-[#181818] transition active:scale-95"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5m0 0 6 6m-6-6 6-6" />
              </svg>
            </button>
          )}

          <section
            aria-label={title}
            className="w-full bg-white text-gray-900 rounded-[14px] p-5 sm:p-7 ring-8 ring-white/40 shadow-[0_24px_40px_-16px_rgba(24,24,24,0.3)]"
          >
          {children}

          {!hideProviders && (
            <>
              <div className="my-4 text-center text-xs text-gray-500">{t('auth.or')}</div>

              <button
                type="button"
                onClick={onGoogle}
                disabled={loading}
                className="h-11 w-full rounded-[6px] border border-gray-200 bg-gray-50/80 hover:bg-gray-100 hover:border-gray-300 flex items-center justify-center gap-2 text-xs font-medium text-gray-700 transition active:scale-[0.98] disabled:opacity-50"
              >
                <GoogleIcon />
                <span>{t('auth.continueGoogle')}</span>
                {recentGoogle && <RecentBadge className="bg-[#e8f0fc] text-[#1457b8]" />}
              </button>
            </>
          )}

          {footerPrompt && <p className="mt-5 text-center text-xs text-gray-600">{footerPrompt}</p>}
          </section>
          {below}
        </div>
      </main>

      {/* Bottom legal footer */}
      <footer className="w-full px-4 pb-6 pt-4 text-center">
        <div className="text-xs">
          <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="inline-block px-3 py-2 hover:underline">
            {t('auth.help')}
          </a>
        </div>
        <p className="mt-2 text-xs text-[#333]">
          {t('legal.before')}{' '}
          <a href={landingUrl('/terms')} className="hover:no-underline underline underline-offset-2">
            {t('legal.terms')}
          </a>{' '}
          {t('legal.and')}{' '}
          <a href={landingUrl('/privacy')} className="hover:no-underline underline underline-offset-2">
            {t('legal.privacy')}
          </a>
          {t('legal.after')}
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
  /** An email link was used last time. */
  recent?: boolean
  onSubmit: (e: FormEvent) => void
}

export function EmailMagicLinkForm({
  email,
  onEmailChange,
  loading,
  submitLabel,
  helperText,
  recent = false,
  onSubmit,
}: EmailMagicLinkFormProps) {
  const t = useT()
  return (
    <form onSubmit={onSubmit}>
      <div className="min-h-[54px] py-1.5 rounded-[6px] border border-gray-300 px-3.5 flex flex-col justify-center focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
        <label htmlFor="auth-email" className="text-[11px] text-gray-500 leading-tight">
          {t('auth.email')}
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
        className="mt-4 w-full h-11 rounded-[4px] bg-[#181818] hover:bg-[#363636] flex items-center justify-center gap-2 text-white text-sm font-medium transition active:scale-[0.99] disabled:opacity-60"
      >
        <span>{loading ? t('auth.working') : submitLabel}</span>
        {recent && !loading && <RecentBadge className="bg-white/20 text-white" />}
      </button>
    </form>
  )
}

interface SubdomainClaimFormProps {
  storeName: string
  onStoreNameChange: (value: string) => void
  subdomain: string
  onSubdomainChange: (value: string) => void
  /** Not the seller's first shop, so its trial is already running. */
  sharesTrial: boolean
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
  sharesTrial,
  phone,
  onPhoneChange,
  availability,
  availabilityReason,
  loading,
  onSubmit,
}: SubdomainClaimFormProps) {
  const t = useT()
  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="min-h-[54px] py-1.5 rounded-[6px] border border-gray-300 px-3.5 flex flex-col justify-center focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
        <label htmlFor="store-name" className="text-[11px] text-gray-500 leading-tight">
          {t('claim.name')}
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
        <div className="min-h-[54px] py-1.5 rounded-[6px] border border-gray-300 px-3.5 flex items-center gap-2 focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
          <div className="flex-1 min-w-0 flex flex-col justify-center">
            <label htmlFor="store-subdomain" className="text-[11px] text-gray-500 leading-tight">
              {t('claim.address')}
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
          <p className="mt-1.5 text-[11px] text-gray-500">{t('claim.checking')}</p>
        )}
        {availability === 'available' && (
          <p className="mt-1.5 text-[11px] text-emerald-700 font-medium">
            {t('claim.available', { address: `${subdomain}.shefly.store` })}
          </p>
        )}
        {availability === 'unavailable' && (
          <p className="mt-1.5 text-[11px] text-red-600">
            {availabilityReason || t('claim.unavailable')}
          </p>
        )}
      </div>

      <div className="min-h-[54px] py-1.5 rounded-[6px] border border-gray-300 px-3.5 flex flex-col justify-center focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 transition">
        <label htmlFor="store-phone" className="text-[11px] text-gray-500 leading-tight">
          {t('claim.phone')}
        </label>
        <PhoneInput id="store-phone" value={phone} onChange={onPhoneChange} />
      </div>

      <p className="text-center text-xs text-gray-600">
        {sharesTrial ? (
          t('claim.sharedTrial')
        ) : (
          <>
            <span className="font-semibold text-gray-900">{t('claim.trial')}</span> {t('claim.noCard')}
          </>
        )}
      </p>

      <label className="tap flex cursor-pointer items-center gap-2.5 text-xs text-gray-700">
        <input type="checkbox" name="accept-terms" required className="h-4 w-4 shrink-0 accent-[#181818]" />
        <span>
          {t('legal.accept')}{' '}
          <a href={landingUrl('/terms')} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            {t('legal.termsFull')}
          </a>{' '}
          {t('legal.and')}{' '}
          <a href={landingUrl('/privacy')} target="_blank" rel="noreferrer" className="underline underline-offset-2">
            {t('legal.privacy')}
          </a>
        </span>
      </label>

      <button
        type="submit"
        disabled={loading || availability === 'unavailable' || availability === 'checking'}
        className="w-full h-11 rounded-[4px] bg-[#181818] hover:bg-[#363636] text-white text-sm font-medium transition active:scale-[0.99] disabled:opacity-60"
      >
        {loading ? t('claim.creating') : t('claim.create')}
      </button>
    </form>
  )
}
