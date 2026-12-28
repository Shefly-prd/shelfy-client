import { ReactNode, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { landingUrl, SUPPORT_HANDLE, SUPPORT_URL, TERMS_VERSION } from '../lib/site'

const UPDATED = new Date(TERMS_VERSION).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const TERMS: [string, ReactNode][] = [
  ['What Shefly is', 'Shefly gives sellers an online shop with its own address, and a dashboard to manage products and orders. By creating a shop or using Shefly, you agree to these terms.'],
  ['Your account', 'You must be at least 18, or have the permission of a parent or guardian. Give correct details, and keep your sign-in email safe. You are responsible for what happens in your account.'],
  [
    'Your shop',
    <ul key="shop">
      <li>You are the seller. Your products, prices, delivery, refunds and customer service are your responsibility.</li>
      <li>You must have the right to sell what you list and to use the names, pictures and files you upload.</li>
      <li>You must follow the law, including tax and consumer protection rules.</li>
    </ul>,
  ],
  ['What you can’t do', 'You can’t use Shefly for anything illegal, for scams, for stolen or fake goods, for content that harms others, or to break or overload the service. We can close a shop or account that does.'],
  ['Free trial and plans', 'A seller’s first shop starts a 14-day free trial, shared by all their shops. After that, each shop needs a paid plan to stay open. Prices are shown on our website and in your dashboard before you pay. Each payment covers 30 days and doesn’t renew by itself. When a trial or plan ends, the shop closes to customers until you pay. Your products and orders are kept. Plan payments aren’t refunded, except where the law requires it. If you were charged by mistake, such as twice for the same plan, contact us.'],
  ['Orders and payments between sellers and customers', 'An order is an agreement between the customer and the seller, not with Shefly. Payments for orders go to the seller’s own payment account. Shefly doesn’t hold that money. If you have a problem with an order, contact the seller first.'],
  ['Other services', 'Shefly works with other companies, such as Money Moves for payments and WhatsApp for messages. Their own terms apply when you use them.'],
  ['Your content', 'What you upload stays yours. You allow us to store it and show it so that your shop can work.'],
  ['If something goes wrong', 'We work to keep Shefly running, but we can’t promise it will always be available or free of mistakes. As far as the law allows, we aren’t responsible for lost sales or other indirect losses. Nothing here takes away rights the law gives you.'],
  ['Ending your use', 'You can delete your shop at any time in Settings. This removes its products, orders and files, and can’t be undone.'],
  ['Changes and law', 'We may update these terms, and will change the date at the top when we do. These terms follow the laws of Nigeria.'],
]

const PRIVACY: [string, ReactNode][] = [
  ['Who this covers', 'This policy is for sellers who use Shefly and for customers who visit or order from a Shefly shop.'],
  [
    'What we collect from sellers',
    <ul key="sellers">
      <li>Your name and email address when you sign in, and your phone number if you give it.</li>
      <li>Your shop’s details, products, pictures, files and orders.</li>
      <li>Which plans you paid for and when. We don’t see or keep your card details.</li>
      <li>When you accepted our terms, and which version.</li>
      <li>If you connect Money Moves, the key that links your account.</li>
    </ul>,
  ],
  ['What we collect from customers', 'When you place an order: your name, phone number, email address, delivery address if one is needed, any note you write, and what you ordered. The seller sees these so they can complete your order.'],
  ['Shop visits', 'We count views and clicks for each shop, with the country and type of device. We keep only daily totals, which don’t say who you are. We don’t use advertising trackers.'],
  ['Cookies and browser storage', 'We use one cookie to keep sellers signed in, for up to 30 days. We also save small things in your browser, such as an order you haven’t finished paying for.'],
  ['How we use it', 'To run shops, sign you in, pass orders to sellers, send order emails, take payment for plans, keep Shefly safe and fix problems. We don’t sell your information.'],
  [
    'Who we share it with',
    <ul key="share">
      <li>The seller you order from.</li>
      <li>Companies that help run Shefly: Cloudflare and Vercel (hosting and storage), Google (sign-in and fonts), Money Moves (payments), and our email delivery service.</li>
      <li>Authorities, when the law requires it.</li>
    </ul>,
  ],
  ['Where it’s kept', 'These companies may store or handle information outside your country.'],
  ['How long we keep it', 'We keep a shop’s information until the seller deletes the shop. Records of plan payments and of accepting our terms are kept after that.'],
  ['Your choices', 'You can ask us for a copy of your information, or to correct or delete it. Customers can also ask the seller they ordered from.'],
  ['Changes', 'We may update this policy, and will change the date at the top when we do.'],
]

export function LegalPage({ page }: { page: 'terms' | 'privacy' }) {
  const title = page === 'terms' ? 'Terms and Conditions' : 'Privacy Policy'

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
    const before = document.title
    document.title = `${title} | Shefly`
    return () => {
      document.title = before
    }
  }, [title])

  return (
    <div className="min-h-dvh bg-[#f9f9f9] text-[#181818]">
      <header className="border-b border-[#e9e9e9]">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between px-4 sm:px-7">
          <Link to={landingUrl()} className="text-[22px] font-bold tracking-[-0.04em]">
            Shefly<span className="text-[#1665d8]">.</span>
          </Link>
          <Link to={page === 'terms' ? '/privacy' : '/terms'} className="tap inline-flex items-center text-sm hover:underline">
            {page === 'terms' ? 'Privacy Policy' : 'Terms'}
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-7 sm:py-16">
        <h1 className="text-[32px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[44px]">{title}</h1>
        <p className="mt-3 text-sm text-[#626262]">Last updated {UPDATED}</p>
        <div className="mt-10 space-y-8 text-base leading-relaxed [&_li]:mt-1.5 [&_ul]:list-disc [&_ul]:pl-5">
          {(page === 'terms' ? TERMS : PRIVACY).map(([heading, body]) => (
            <section key={heading}>
              <h2 className="text-xl font-semibold tracking-[-0.02em]">{heading}</h2>
              <div className="mt-2">{body}</div>
            </section>
          ))}
          <section>
            <h2 className="text-xl font-semibold tracking-[-0.02em]">Need help?</h2>
            <p className="mt-2">
              Message us on X:{' '}
              <a href={SUPPORT_URL} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                {SUPPORT_HANDLE}
              </a>
            </p>
          </section>
        </div>
      </main>
    </div>
  )
}
