import { ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  DomainPreview,
  OrderPreview,
  ProductsPreview,
  StorefrontPreview,
} from '../components/LandingPreviews'
import { sellerUrl } from '../lib/site'

interface Feature {
  id: string
  title: string
  description: string
  highlights: string[]
  preview: ReactNode
}

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#how-it-works', label: 'How it works' },
]

const FEATURES: Feature[] = [
  {
    id: 'catalog',
    title: 'Physical and digital products',
    description:
      'List physical items or upload digital downloads up to 95MB. Files stay protected in private storage until you choose to share them.',
    highlights: ['Up to 95MB per digital file', 'Private file storage', 'Stock counts for physical items'],
    preview: <ProductsPreview />,
  },
  {
    id: 'orders',
    title: 'Orders without customer accounts',
    description:
      'Customers browse your catalog and place orders in seconds without creating an account. Every order gets a clean reference and an instant alert.',
    highlights: ['No account needed for buyers', 'A unique reference on every order', 'Order status from pending to fulfilled'],
    preview: <OrderPreview />,
  },
  {
    id: 'storefront',
    title: 'Your own storefront and domain',
    description:
      'Launch on your own Shefly subdomain in seconds and connect a custom domain whenever your brand is ready.',
    highlights: ['A .shefly.store address from day one', 'Connect a domain you already own', 'Designed for mobile shoppers'],
    preview: <DomainPreview />,
  },
]

const STEPS = [
  {
    title: 'Create your account',
    description: 'Sign up with a passwordless magic link or Google in seconds and claim your store name.',
  },
  {
    title: 'Add your products',
    description: 'Upload product photos, set pricing, and attach digital files up to 95MB if needed.',
  },
  {
    title: 'Share your store link',
    description: 'Publish your storefront on a .shefly.store subdomain or connect your own custom domain.',
  },
  {
    title: 'Manage your orders',
    description: 'Track incoming orders, confirm fulfillment, and keep every customer interaction organized.',
  },
]

// Every section shares this container so left and right edges line up down the page.
const CONTAINER = 'mx-auto w-full max-w-[1200px] px-5 sm:px-8'

const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1665d8]'

function StartStoreLink({
  size = 'md',
  inverted = false,
  className = '',
}: {
  size?: 'sm' | 'md'
  inverted?: boolean
  className?: string
}) {
  const sizing = size === 'sm' ? 'h-10 px-4 text-sm' : 'h-12 px-6 text-base'
  const colors = inverted
    ? 'bg-white text-[#0b2340] hover:bg-[#e6edf7] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'
    : `bg-[#1665d8] text-white hover:bg-[#1254b5] ${FOCUS}`

  return (
    <Link
      to={sellerUrl('/signup')}
      className={`items-center justify-center whitespace-nowrap rounded-[8px] font-semibold transition-colors ${sizing} ${colors} ${className || 'inline-flex'}`}
    >
      Start your store
    </Link>
  )
}

function Wordmark({ className = '' }: { className?: string }) {
  return (
    <Link
      to="/"
      className={`rounded-[4px] text-[22px] font-bold leading-none tracking-[-0.03em] text-[#0b2340] ${FOCUS} ${className}`}
    >
      Shefly<span className="text-[#1665d8]">.</span>
    </Link>
  )
}

export default function LandingPage() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  return (
    <div className="landing min-h-screen bg-white text-[#0b2340]">
      <header className="sticky top-0 z-50 border-b border-[#dfe5ec] bg-white">
        <div className={`${CONTAINER} flex h-16 items-center gap-10`}>
          <Wordmark />

          <nav aria-label="Primary" className="hidden items-center gap-8 md:flex">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className={`rounded-[4px] text-[15px] font-medium text-[#4a5b70] transition-colors hover:text-[#0b2340] ${FOCUS}`}
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-2 sm:gap-6">
            <Link
              to={sellerUrl('/login')}
              className={`hidden rounded-[4px] text-[15px] font-medium text-[#4a5b70] transition-colors hover:text-[#0b2340] sm:block ${FOCUS}`}
            >
              Log in
            </Link>
            <StartStoreLink size="sm" />
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-menu"
              className={`-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-[8px] text-[#0b2340] md:hidden ${FOCUS}`}
            >
              <svg
                viewBox="0 0 24 24"
                className="h-6 w-6"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d={mobileMenuOpen ? 'M6 6l12 12M18 6L6 18' : 'M4 8h16M4 16h16'} />
              </svg>
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            id="mobile-menu"
            aria-label="Mobile"
            className="absolute inset-x-0 top-full border-b border-t border-[#dfe5ec] bg-white md:hidden"
          >
            <div className={`${CONTAINER} divide-y divide-[#dfe5ec]`}>
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-4 text-base font-medium ${FOCUS}`}
                >
                  {link.label}
                </a>
              ))}
              <Link to={sellerUrl('/login')} className={`block py-4 text-base font-medium ${FOCUS}`}>
                Log in
              </Link>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero */}
        <section className="py-14 sm:py-20 lg:py-24">
          <div className={`${CONTAINER} grid items-center gap-12 lg:grid-cols-12 lg:gap-8`}>
            <div className="lg:col-span-5">
              <h1 className="text-[42px] font-bold leading-[1.05] tracking-[-0.035em] sm:text-[56px] lg:text-[60px]">
                Sell smarter, own your storefront.
              </h1>
              <p className="mt-6 max-w-[46ch] text-lg leading-[1.6] text-[#4a5b70]">
                Create a fast, mobile-ready storefront for physical and digital products. Manage orders, files, and
                custom domains from one simple dashboard.
              </p>
              <StartStoreLink className="mt-8 inline-flex" />
            </div>

            <div className="min-w-0 lg:col-span-7 lg:pl-8">
              <StorefrontPreview />
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-16 border-t border-[#dfe5ec]">
          <div className={`${CONTAINER} divide-y divide-[#dfe5ec]`}>
            {FEATURES.map((feature) => (
              <article
                key={feature.id}
                className="grid items-center gap-10 py-14 sm:py-20 lg:grid-cols-12 lg:gap-8"
              >
                <div className="lg:col-span-5">
                  <h2 className="text-[28px] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[34px]">
                    {feature.title}
                  </h2>
                  <p className="mt-4 max-w-[50ch] text-[17px] leading-[1.6] text-[#4a5b70]">{feature.description}</p>
                  <ul className="mt-6 max-w-[50ch] list-disc space-y-2 pl-5 text-[15px] leading-[1.6] marker:text-[#1665d8]">
                    {feature.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="min-w-0 lg:col-span-7 lg:pl-8">{feature.preview}</div>
              </article>
            ))}
          </div>
        </section>

        {/* Steps */}
        <section id="how-it-works" className="scroll-mt-16 bg-[#f2f5f9] py-16 sm:py-24">
          <div className={`${CONTAINER} grid gap-10 lg:grid-cols-12 lg:gap-8`}>
            <div className="self-start lg:sticky lg:top-32 lg:col-span-5">
              <h2 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">
                From setup to first sale
              </h2>
              <p className="mt-4 max-w-[42ch] text-[17px] leading-[1.6] text-[#4a5b70]">
                Launch your catalog, manage products in one place, and start accepting orders.
              </p>
              <StartStoreLink className="mt-8 inline-flex" />
            </div>

            <ol className="divide-y divide-[#cfd8e3] border-y border-[#cfd8e3] lg:col-span-7 lg:ml-8">
              {STEPS.map((step, index) => (
                <li key={step.title} className="grid grid-cols-[2.5rem_1fr] py-7 sm:grid-cols-[4rem_1fr]">
                  <span aria-hidden="true" className="text-xl font-bold leading-[1.4] text-[#1665d8]">
                    {index + 1}
                  </span>
                  <div>
                    <h3 className="text-xl font-bold leading-[1.4] tracking-[-0.015em]">{step.title}</h3>
                    <p className="mt-1.5 max-w-[56ch] text-base leading-[1.6] text-[#4a5b70]">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Closing call to action */}
        <section className="bg-[#0b2340] py-16 text-white sm:py-20">
          <div className={`${CONTAINER} flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center`}>
            <div>
              <h2 className="text-[32px] font-bold leading-[1.1] tracking-[-0.03em] sm:text-[42px]">
                Ready to start selling?
              </h2>
              <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.6] text-[#b9c7d9]">
                Create your free Shefly store in under a minute. No credit card or complex setup required.
              </p>
            </div>
            <StartStoreLink inverted />
          </div>
        </section>
      </main>

      <footer className="py-10">
        <div className={`${CONTAINER} flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between`}>
          <Wordmark className="self-start sm:self-auto" />
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-[15px] text-[#4a5b70]">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={`rounded-[4px] hover:text-[#0b2340] ${FOCUS}`}>
                {link.label}
              </a>
            ))}
            <Link to={sellerUrl('/login')} className={`rounded-[4px] hover:text-[#0b2340] ${FOCUS}`}>
              Log in
            </Link>
            <Link to={sellerUrl('/signup')} className={`rounded-[4px] hover:text-[#0b2340] ${FOCUS}`}>
              Start your store
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  )
}
