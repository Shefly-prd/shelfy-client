import { ReactNode, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Disclosure,
  Eyebrow,
  FOCUS,
  GlyphName,
  PixelGlyph,
  RAISED,
  Section,
  SectionHead,
} from '../components/LandingParts'
import {
  ClaimPreview,
  DesignPreview,
  DomainPreview,
  OrderPreview,
  ProductsPreview,
  SharePreview,
  StorefrontPreview,
} from '../components/LandingPreviews'
import { LOGIN_OPEN, sellerUrl, SIGNUP_OPEN, SUPPORT_URL } from '../lib/site'
import { slugifyStoreName } from '../lib/storeName'

// Keep these in step with backend/src/pricing/plans.ts.
const TRIAL_DAYS = 14
const PRO_PRICE = '₦15,000'
const STARTER_PRICE = '₦5,000'

const NAV_LINKS = [
  { href: '#features', label: 'Features' },
  { href: '#use-cases', label: 'Use cases' },
  { href: '#how-it-works', label: 'How it works' },
  { href: '#pricing', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
]

const OLD_WAYS = [
  {
    title: 'Selling in your DMs',
    points: ['Answering "how much?" all day', 'Orders lost between chats', 'No single place to see your products'],
  },
  {
    title: 'Selling on a marketplace',
    points: ['Your products beside your competitors', 'An address that isn’t yours', 'A page that looks like everyone else’s'],
  },
]

const NEW_WAY = [
  'One link with every product and price',
  'Every order saved with its own reference',
  'Your name, your design, your domain',
]

const FEATURES: { glyph: GlyphName; color: string; title: string; description: string; note: string }[] = [
  {
    glyph: 'bag',
    color: 'text-[#181818]',
    title: 'Sell anything',
    description: 'List physical products with stock counts, digital downloads up to 95MB, and services.',
    note: 'All in one catalog.',
  },
  {
    glyph: 'chat',
    color: 'text-[#5fbf74]',
    title: 'Orders on WhatsApp',
    description: 'Customers order without an account, then message you with the details already filled in.',
    note: 'You get an email too.',
  },
  {
    glyph: 'card',
    color: 'text-[#e8b130]',
    title: 'Online payments',
    description: 'Connect your own Money Moves account and take naira payments at checkout.',
    note: 'Paid to you, not to us.',
  },
  {
    glyph: 'design',
    color: 'text-[#9a8df0]',
    title: 'Your own look',
    description: 'Start from a ready-made design, then change the colours, fonts, sections and words.',
    note: 'No code needed.',
  },
]

const USE_CASES: { glyph: GlyphName; color: string; title: string; description: string }[] = [
  {
    glyph: 'bag',
    color: 'text-[#1665d8]',
    title: 'For shops and makers',
    description:
      'Fashion, food, homeware or anything else you deliver. Show photos and prices, keep count of your stock, and see each order from pending to fulfilled.',
  },
  {
    glyph: 'download',
    color: 'text-[#9a8df0]',
    title: 'For digital creators',
    description:
      'Sell ebooks, templates, music or presets. Files stay private, and buyers who pay online get their download link straight away.',
  },
  {
    glyph: 'calendar',
    color: 'text-[#5fbf74]',
    title: 'For service businesses',
    description:
      'Hair, repairs, lessons and more. List what you offer and say whether you go to the customer, they come to you, or they can choose.',
  },
]

const STEPS: { title: string; description: string; preview: ReactNode }[] = [
  {
    title: 'Claim your name',
    description: 'Sign up with Google or an email link, then choose your address on shefly.store.',
    preview: <ClaimPreview />,
  },
  {
    title: 'Add what you sell',
    description: 'Upload photos, set your prices, and attach files if you sell downloads.',
    preview: <ProductsPreview />,
  },
  {
    title: 'Share your link',
    description: 'Publish your shop and post the link anywhere. Orders reach you on WhatsApp and are saved in your dashboard.',
    preview: <SharePreview />,
  },
]

const INSIDE: { glyph: GlyphName; color: string; title: string; description: string; tags: string; preview: ReactNode }[] =
  [
    {
      glyph: 'chat',
      color: 'text-[#1665d8]',
      title: 'Every order in one list',
      description:
        'See who ordered, what they owe and what still needs sending. Each order has a reference you and your customer can both quote.',
      tags: 'Pending | Confirmed | Fulfilled',
      preview: <OrderPreview />,
    },
    {
      glyph: 'design',
      color: 'text-[#9a8df0]',
      title: 'A shop that looks like you',
      description:
        'Pick a design and make it yours. Add a gallery, reviews, common questions or a contact section, and see each change as you make it.',
      tags: 'Colours | Fonts | Sections',
      preview: <DesignPreview />,
    },
    {
      glyph: 'globe',
      color: 'text-[#5fbf74]',
      title: 'An address you own',
      description:
        'Start on a shefly.store address, then connect a domain you already own whenever you’re ready. Your shop works at both.',
      tags: 'Shefly address | Custom domain',
      preview: <DomainPreview />,
    },
  ]

const STARTER_INCLUDES = [
  'Physical, digital and service listings',
  'Orders on WhatsApp and by email',
  'Online payments to your own account',
  '3 store designs',
  '3 images per product',
  'Analytics: views, clicks, countries and devices',
  'No “Powered by Shefly” on your shop',
]

const PRO_INCLUDES = ['Everything in Starter', 'Your own domain', 'All 6 store designs', 'Monthly sales reports', '5 images per product']

const FAQS = [
  {
    question: 'What is Shefly?',
    answer:
      'Shefly gives you an online shop with its own address. You add your products, share the link, and manage your orders from one dashboard.',
  },
  {
    question: 'What can I sell?',
    answer: 'Physical products, digital files up to 95MB each, and services such as hair, repairs or lessons.',
  },
  {
    question: 'Do my customers need an account?',
    answer: 'No. They choose what they want, enter their details and place the order.',
  },
  {
    question: 'How do I get paid?',
    answer:
      'Connect your own Money Moves account to take naira payments at checkout. Without one, you arrange payment with each customer on WhatsApp.',
  },
  {
    question: 'What happens when my trial ends?',
    answer: `Your shop closes to customers until you pay for a plan. Your products and orders are kept, and the shop opens again once your payment is confirmed.`,
  },
  {
    question: 'Can I use my own domain?',
    answer: 'Yes, on the Pro plan, including its free trial. You connect a domain you already own from your dashboard.',
  },
]

const BUTTON = `inline-flex h-12 items-center justify-center whitespace-nowrap rounded-[4px] px-7 text-[15px] tracking-[-0.01em] transition-colors ${FOCUS}`
const PRIMARY = `${BUTTON} bg-[#181818] text-white hover:bg-[#363636]`
const SECONDARY = `${BUTTON} border border-[#181818] bg-white hover:bg-[#f1f1f1]`

const START_URL = SIGNUP_OPEN ? sellerUrl('/signup') : '/waitlist'

function StartLink({ className = PRIMARY, children = 'Start free trial', plan }: { className?: string; children?: ReactNode; plan?: 'starter' | 'pro' }) {
  return (
    <Link to={plan && SIGNUP_OPEN ? `${START_URL}?plan=${plan}` : START_URL} className={className}>
      {children}
    </Link>
  )
}

function LoginLink({ className }: { className: string }) {
  if (!LOGIN_OPEN) {
    return (
      <button type="button" disabled className={`${className} pointer-events-none text-[#626262]`}>
        Coming soon
      </button>
    )
  }
  return (
    <Link to={sellerUrl('/login')} className={className}>
      Log in
    </Link>
  )
}

function Wordmark({ className = 'text-[22px]' }: { className?: string }) {
  return (
    <Link to="/" className={`rounded-[4px] font-bold leading-none tracking-[-0.04em] ${FOCUS} ${className}`}>
      Shefly<span className="text-[#1665d8]">.</span>
    </Link>
  )
}

function Bullets({ items, className = '' }: { items: string[]; className?: string }) {
  return (
    <ul className={`space-y-2.5 text-[15px] leading-snug tracking-[-0.02em] text-[#626262] ${className}`}>
      {items.map((item) => (
        <li key={item} className="flex gap-3">
          <span aria-hidden="true" className="mt-[9px] h-px w-2.5 shrink-0 bg-current" />
          {item}
        </li>
      ))}
    </ul>
  )
}

/** Starts sign-up (or the waitlist) with the shop's name filled in. A plain form, because sign-up can be on another host. */
function ClaimBox() {
  const [name, setName] = useState('')
  const slug = slugifyStoreName(name)

  return (
    <form
      action={START_URL}
      className="mx-auto w-full max-w-[560px] rounded-[14px] bg-white/40 p-2 text-left shadow-[0_20px_36px_-18px_rgba(24,24,24,0.3)]"
    >
      <div className="overflow-hidden rounded-[10px] bg-white">
        <label className="flex items-center gap-3 border-b border-[#ebebeb] px-4 focus-within:shadow-[inset_0_0_0_2px_#1665d8]">
          <PixelGlyph name="spark" className="h-3.5 w-3.5 shrink-0 text-[#1665d8]" />
          <span className="sr-only">Shop name</span>
          <input
            name="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="What’s your shop called?"
            required
            maxLength={80}
            autoComplete="off"
            className="h-14 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-[#6f6f6f]"
          />
        </label>
        <div className="flex items-center justify-between gap-3 py-2 pl-4 pr-2">
          <p className="min-w-0 truncate text-sm text-[#626262]">
            <span className={slug ? 'font-medium text-[#181818]' : ''}>{slug || 'yourshop'}</span>.shefly.store
          </p>
          <button
            type="submit"
            className={`h-10 shrink-0 rounded-[4px] bg-[#181818] px-4 text-sm text-white transition-colors hover:bg-[#363636] ${FOCUS}`}
          >
            Claim it
          </button>
        </div>
      </div>
    </form>
  )
}

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const link = `rounded-[4px] text-[15px] tracking-[-0.01em] hover:text-[#626262] ${FOCUS}`

  return (
    <header className="sticky top-0 z-50 border-b border-[#e9e9e9] bg-[#f9f9f9]">
      <div className="mx-auto flex h-16 max-w-[1376px] items-center justify-between gap-4 px-4 sm:px-7 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Wordmark className="justify-self-start text-[22px]" />

        <nav aria-label="Primary" className="hidden items-center gap-6 lg:flex">
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} className={link}>
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 justify-self-end sm:gap-5">
          <LoginLink className={`${link} hidden sm:block`} />
          <StartLink
            className={`inline-flex h-11 items-center whitespace-nowrap rounded-[4px] bg-[#181818] px-4 text-[15px] text-white transition-colors hover:bg-[#363636] ${FOCUS}`}
          />
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className={`-mr-2 inline-flex h-11 w-11 items-center justify-center rounded-[4px] lg:hidden ${FOCUS}`}
          >
            <svg viewBox="0 0 24 24" className="h-6 w-6" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              <path d={menuOpen ? 'M6 6l12 12M18 6L6 18' : 'M4 8h16M4 16h16'} />
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-menu"
          aria-label="Mobile"
          className="absolute inset-x-0 top-full divide-y divide-[#e9e9e9] border-y border-[#e9e9e9] bg-[#f9f9f9] px-4 sm:px-7 lg:hidden"
        >
          {NAV_LINKS.map((item) => (
            <a key={item.href} href={item.href} onClick={() => setMenuOpen(false)} className={`block py-4 ${FOCUS}`}>
              {item.label}
            </a>
          ))}
          <LoginLink className={`block w-full py-4 text-left ${FOCUS}`} />
        </nav>
      )}
    </header>
  )
}

function Hero() {
  return (
    <section className="sky relative overflow-hidden px-4 pt-16 text-center sm:px-7 sm:pt-24">
      <PixelGlyph name="cloud" className="absolute left-[6%] top-[46%] hidden w-32 text-white/80 lg:block" />
      <PixelGlyph name="cloud" className="absolute right-[5%] top-[34%] hidden w-24 text-white/70 lg:block" />
      <PixelGlyph name="cloud" className="absolute -right-10 top-[78%] hidden w-48 text-white/80 lg:block" />
      <PixelGlyph name="cloud" className="absolute -left-12 top-[84%] hidden w-44 text-white/70 lg:block" />

      <div className="relative">
        <Eyebrow>online storefronts</Eyebrow>
        <h1 className="mt-4 text-balance text-[42px] font-semibold leading-[1.08] tracking-[-0.035em] sm:text-[60px]">
          Your own shop online.
          <br /> Open in minutes.
        </h1>
        <p className="mx-auto mt-5 max-w-[52ch] text-balance text-lg leading-[1.4] tracking-[-0.02em]">
          Sell products, downloads and services from one link. Take orders on WhatsApp and manage everything in one
          simple dashboard.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <StartLink />
          <a href="#how-it-works" className={SECONDARY}>
            See how it works
          </a>
        </div>

        <div className="relative z-10 mt-10">
          <ClaimBox />
        </div>
        <div className="mx-auto -mt-3 max-w-[940px]">
          <div className="max-h-[440px] overflow-hidden px-1.5 pt-1.5">
            <StorefrontPreview />
          </div>
        </div>
      </div>
    </section>
  )
}

function HowItWorks() {
  const [active, setActive] = useState(0)

  return (
    <section
      id="how-it-works"
      className="sky-up relative scroll-mt-16 border-t border-[#e9e9e9] px-4 py-20 sm:px-7 lg:py-[120px]"
    >
      <SectionHead eyebrow="how it works" title={
          <>
            From idea to open shop <br className="hidden sm:block" />
            in three steps
          </>
        }>
        No developer and no complicated setup. If you can post a photo, you can open a shop.
      </SectionHead>

      <div className="mx-auto mt-14 grid max-w-[1320px] border border-white/80 bg-white/25 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)]">
        <ol className="divide-y divide-white/80 lg:border-r lg:border-white/80">
          {STEPS.map((step, index) => {
            const isActive = active === index
            return (
              <li key={step.title} className="p-1.5">
                <button
                  type="button"
                  onClick={() => setActive(index)}
                  aria-pressed={isActive}
                  className={`block w-full rounded-[10px] p-5 text-left transition-colors ${FOCUS} ${isActive ? RAISED : 'hover:bg-white/40'}`}
                >
                  <span
                    className={`inline-block rounded-[3px] px-2 py-1.5 text-sm font-medium leading-none ${
                      isActive ? 'bg-[#181818] text-white' : 'bg-white/70 text-[#4d4d4d]'
                    }`}
                  >
                    Step {index + 1}
                  </span>
                  <span className="mt-7 block text-2xl font-medium leading-tight tracking-[-0.02em]">{step.title}</span>
                  <span className="mt-2.5 block max-w-[46ch] text-[15px] leading-[1.4] tracking-[-0.01em]">
                    {step.description}
                  </span>
                </button>
                {isActive && <div className="preview-in px-2 py-5 lg:hidden">{step.preview}</div>}
              </li>
            )
          })}
        </ol>
        <div className="hidden items-center justify-center p-10 lg:flex">
          <div key={active} className="preview-in w-full max-w-[560px]">
            {STEPS[active].preview}
          </div>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  const cell = 'border-white/70 p-6 sm:p-8'
  const link = `inline-block rounded-[4px] py-1.5 text-[15px] hover:underline ${FOCUS}`
  return (
    <footer className="mt-24 border border-white/70 bg-white/20 text-left lg:mt-32">
      <div className="grid sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr]">
        <div className={`${cell} border-b sm:col-span-2 lg:col-span-1 lg:border-b-0 lg:border-r`}>
          <Wordmark className="text-[32px]" />
          <p className="mt-4 max-w-[38ch] text-[15px] leading-[1.4]">
            Online shops for people who sell products, downloads and services.
          </p>
        </div>
        <nav aria-label="Footer" className={`${cell} border-b sm:border-b-0 sm:border-r`}>
          <Eyebrow>explore</Eyebrow>
          <ul className="mt-3">
            {NAV_LINKS.map((item) => (
              <li key={item.href}>
                <a href={item.href} className={link}>
                  {item.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <nav aria-label="Account" className={cell}>
          <Eyebrow>your shop</Eyebrow>
          <ul className="mt-3">
            <li>
              <StartLink className={link} />
            </li>
            <li>
              <LoginLink className={link} />
            </li>
          </ul>
        </nav>
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-white/70 px-6 py-4 text-sm sm:px-8">
        <p className="mr-auto">© {new Date().getFullYear()} Shefly</p>
        <Link to="/terms" className={`rounded-[4px] py-1.5 hover:underline ${FOCUS}`}>
          Terms
        </Link>
        <Link to="/privacy" className={`rounded-[4px] py-1.5 hover:underline ${FOCUS}`}>
          Privacy Policy
        </Link>
        <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className={`rounded-[4px] py-1.5 hover:underline ${FOCUS}`}>
          Need help?
        </a>
      </div>
    </footer>
  )
}

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[#f9f9f9] text-[#181818]">
      <Header />

      {/* overflow-x-clip: the stars on the side rules reach past the edge on small screens */}
      <main className="overflow-x-clip">
        <Hero />

        <div className="mx-auto max-w-[1376px] border-x border-[#e9e9e9]">
          <Section>
            <SectionHead eyebrow="the difference" title={
                <>
                  Less back and forth, <br className="hidden sm:block" />
                  more selling
                </>
              }>
              Give customers one place to see what you sell, what it costs and how to order it.
            </SectionHead>
            <div className="mt-14 grid border border-[#e9e9e9] md:grid-cols-2 lg:grid-cols-[3fr_3fr_4fr]">
              {OLD_WAYS.map((way, index) => (
                <div
                  key={way.title}
                  className={`border-b border-[#e9e9e9] p-6 lg:border-b-0 lg:border-r ${index === 0 ? 'md:border-r' : ''}`}
                >
                  <span aria-hidden="true" className="flex h-7 w-7 items-center justify-center bg-white">
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 3l10 10M13 3 3 13" />
                    </svg>
                  </span>
                  <h3 className="mt-12 text-xl font-medium tracking-[-0.02em] lg:mt-24">{way.title}</h3>
                  <Bullets items={way.points} className="mt-5" />
                </div>
              ))}
              <div className="p-1.5 md:col-span-2 lg:col-span-1">
                <div className={`${RAISED} h-full p-[18px]`}>
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 items-center justify-center rounded-[4px] bg-[#1665d8] text-white"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                      <path d="m2.5 8.5 3.5 3.5 7.5-8" />
                    </svg>
                  </span>
                  <h3 className="mt-12 text-xl font-medium tracking-[-0.02em] lg:mt-24">Selling with Shefly</h3>
                  <Bullets items={NEW_WAY} className="mt-5" />
                </div>
              </div>
            </div>
          </Section>

          <Section id="features">
            <SectionHead eyebrow="features" title="Everything you need to run your shop">
              From your first product to your hundredth order, without stitching tools together.
            </SectionHead>
            <ul className="mt-14 grid border-l border-t border-[#e9e9e9] sm:grid-cols-2 xl:grid-cols-4">
              {FEATURES.map((feature) => (
                <li key={feature.title} className="border-b border-r border-[#e9e9e9] p-1.5">
                  <div className={`${RAISED} flex h-full flex-col p-6`}>
                    <PixelGlyph name={feature.glyph} className={`h-9 w-9 ${feature.color}`} />
                    <h3 className="mt-12 text-2xl font-medium leading-tight tracking-[-0.02em] xl:mt-20">
                      {feature.title}
                    </h3>
                    <p className="mt-3 text-[15px] leading-[1.4] tracking-[-0.02em]">{feature.description}</p>
                    <p className="mt-auto pt-3 text-[13px] italic text-[#626262]">{feature.note}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Section>

          <Section id="use-cases">
            <SectionHead eyebrow="use cases" title="Built for the way you sell">
              Sell one kind of thing or mix all three in the same shop.
            </SectionHead>
            <div className="mt-14 border border-[#e9e9e9]">
              {USE_CASES.map((useCase, index) => (
                <Disclosure key={useCase.title} title={useCase.title} lead={`00${index + 1}`} startOpen={index === 0} large>
                  <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:gap-10 sm:pl-[72px]">
                    <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-[14px] border-[6px] border-[#ececec] bg-[linear-gradient(#ececec,#ececec),linear-gradient(#ececec,#ececec)] bg-[length:100%_1px,1px_100%] bg-center bg-no-repeat">
                      <span className="flex h-[68px] w-[68px] items-center justify-center rounded-[10px] border border-[#e2e2e2] bg-white">
                        <PixelGlyph name={useCase.glyph} className={`h-8 w-8 ${useCase.color}`} />
                      </span>
                    </div>
                    <p className="max-w-[60ch] text-base leading-[1.5] tracking-[-0.01em]">{useCase.description}</p>
                  </div>
                </Disclosure>
              ))}
            </div>
          </Section>
        </div>

        <HowItWorks />

        <div className="mx-auto max-w-[1376px] border-x border-[#e9e9e9]">
          <Section>
            <SectionHead eyebrow="inside shefly" title="See what you’ll be working with">
              The same simple dashboard on your phone and your computer.
            </SectionHead>
            <div className="mt-14 space-y-10 lg:space-y-14">
              {INSIDE.map((item, index) => (
                <article key={item.title} className="grid border border-[#e9e9e9] lg:grid-cols-2">
                  <div className={`flex flex-col bg-white p-6 sm:p-8 ${index % 2 ? 'lg:order-2' : ''}`}>
                    <PixelGlyph name={item.glyph} className={`h-9 w-auto self-start ${item.color}`} />
                    <h3 className="mt-10 text-2xl font-medium leading-tight tracking-[-0.02em] lg:mt-auto lg:pt-12">
                      {item.title}
                    </h3>
                    <p className="mt-3 max-w-[56ch] text-base leading-[1.45] tracking-[-0.02em]">{item.description}</p>
                    <p className="mt-6 text-[13px] italic text-[#626262] lg:mt-12">{item.tags}</p>
                  </div>
                  <div
                    className={`flex min-w-0 items-center justify-center border-t border-[#e9e9e9] bg-[linear-gradient(#ececec_1px,transparent_1px),linear-gradient(90deg,#ececec_1px,transparent_1px)] bg-[length:88px_88px] bg-center p-4 sm:p-10 lg:min-h-[380px] lg:border-t-0 ${
                      index % 2 ? 'lg:border-r' : 'lg:border-l'
                    }`}
                  >
                    <div className="w-full max-w-[500px]">{item.preview}</div>
                  </div>
                </article>
              ))}
            </div>
          </Section>

          <Section id="pricing">
            <SectionHead eyebrow="pricing" title="Two simple plans">
              Try either one free for {TRIAL_DAYS} days. Pay only if you want to keep your shop open.
            </SectionHead>
            <div className="mx-auto mt-14 grid max-w-[1200px] border border-[#e9e9e9] lg:grid-cols-3">
              <div className="flex flex-col p-6 sm:p-7">
                <PixelGlyph name="spark" className="h-9 w-9 text-[#e8b130]" />
                <h3 className="mt-6 text-2xl font-medium tracking-[-0.02em]">Free trial</h3>
                <p className="mt-1.5 text-[13px] italic text-[#626262]">For trying things out</p>
                <p className="mt-6 text-[44px] font-medium leading-tight tracking-[-0.02em]">₦0</p>
                <p className="text-[15px] text-[#626262]">for {TRIAL_DAYS} days</p>
                <StartLink className={`${SECONDARY} mt-6 w-full`} />
                <Bullets
                  items={['Try Starter or Pro', 'Switch between them during the trial', 'No card needed to start', 'Publish whenever you’re ready']}
                  className="mt-6 border-t border-[#e9e9e9] pt-6"
                />
              </div>
              <div className="flex flex-col border-t border-[#e9e9e9] p-6 sm:p-7 lg:border-l lg:border-t-0">
                <PixelGlyph name="chat" className="h-9 w-9 text-[#5fbf74]" />
                <h3 className="mt-6 text-2xl font-medium tracking-[-0.02em]">Starter</h3>
                <p className="mt-1.5 text-[13px] italic text-[#626262]">For selling on your Shefly address</p>
                <p className="mt-6 text-[44px] font-medium leading-tight tracking-[-0.02em]">{STARTER_PRICE}</p>
                <p className="text-[15px] text-[#626262]">per shop, for 30 days</p>
                <StartLink plan="starter" className={`${SECONDARY} mt-6 w-full`}>
                  Try Starter free
                </StartLink>
                <Bullets items={STARTER_INCLUDES} className="mt-6 border-t border-[#e9e9e9] pt-6" />
              </div>
              <div className="border-t border-[#e9e9e9] p-1.5 lg:border-l lg:border-t-0">
                <div className={`${RAISED} flex h-full flex-col p-[18px] sm:p-[22px]`}>
                  <PixelGlyph name="bag" className="h-9 w-9 text-[#1665d8]" />
                  <h3 className="mt-6 text-2xl font-medium tracking-[-0.02em]">Pro</h3>
                  <p className="mt-1.5 text-[13px] italic text-[#626262]">For selling on your own domain</p>
                  <p className="mt-6 text-[44px] font-medium leading-tight tracking-[-0.02em]">{PRO_PRICE}</p>
                  <p className="text-[15px] text-[#626262]">per shop, for 30 days</p>
                  <StartLink plan="pro" className={`${PRIMARY} mt-6 w-full`}>
                    Try Pro free
                  </StartLink>
                  <Bullets items={PRO_INCLUDES} className="mt-6 border-t border-[#e9e9e9] pt-6" />
                </div>
              </div>
            </div>
          </Section>

          <Section id="faq">
            <SectionHead eyebrow="faq" title="Questions, answered" />
            <div className="mt-14 grid items-start gap-y-0 border border-[#e9e9e9] lg:grid-cols-2">
              {[FAQS.slice(0, 3), FAQS.slice(3)].map((column, index) => (
                <div key={index} className={index === 0 ? 'border-b border-[#e9e9e9] lg:border-b-0' : 'lg:border-l lg:border-[#e9e9e9]'}>
                  {column.map((faq, row) => (
                    <Disclosure key={faq.question} title={faq.question} startOpen={index === 0 && row === 0}>
                      <p className="max-w-[60ch] text-[15px] leading-[1.5] tracking-[-0.01em]">{faq.answer}</p>
                    </Disclosure>
                  ))}
                </div>
              ))}
            </div>
          </Section>
        </div>

        <section className="sky relative overflow-hidden border-t border-[#e9e9e9] px-4 pt-20 text-center sm:px-7 lg:pt-[120px]">
          <PixelGlyph name="bag" className="absolute left-[12%] top-32 hidden h-10 w-10 text-[#9a8df0]/60 lg:block" />
          <PixelGlyph name="chat" className="absolute right-[12%] top-56 hidden h-10 w-10 text-[#5fbf74]/60 lg:block" />
          <div className="relative mx-auto max-w-[1320px]">
            <SectionHead eyebrow="ready to start?" title="Open your shop today">
              Try Starter or Pro free for {TRIAL_DAYS} days. No card needed.
            </SectionHead>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <StartLink />
              <LoginLink className={SECONDARY} />
            </div>
            <Footer />
          </div>
        </section>
      </main>
    </div>
  )
}
