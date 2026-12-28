import { ReactNode } from 'react'

/*
 * Static miniatures of the real product, shown on the landing page.
 * They mirror the customer storefront (backend/public/storefront) and the
 * seller dashboard. Each is exposed to assistive tech as a single image.
 */

type ArtName = 'tote' | 'headphones' | 'lamp' | 'guide'

const ART_BACKGROUND: Record<ArtName, string> = {
  tote: '#e9e2d3',
  headphones: '#d5dde6',
  lamp: '#f0d9b5',
  guide: '#cfdccf',
}

const ART: Record<ArtName, ReactNode> = {
  tote: (
    <>
      <path d="M76 88V66a24 24 0 0 1 48 0v22" fill="none" stroke="#b49f78" strokeWidth="7" />
      <path d="M54 82h92l8 86H46z" fill="#faf6ec" />
      <path d="M54 82h92l1 9H53z" fill="#e6dcc6" />
      <circle cx="100" cy="128" r="16" fill="#b5482f" />
    </>
  ),
  headphones: (
    <>
      <path d="M52 122v-16a48 48 0 0 1 96 0v16" fill="none" stroke="#24313f" strokeWidth="10" />
      <rect x="40" y="108" width="26" height="50" rx="12" fill="#24313f" />
      <rect x="134" y="108" width="26" height="50" rx="12" fill="#24313f" />
      <rect x="60" y="112" width="12" height="42" rx="6" fill="#8496a8" />
      <rect x="128" y="112" width="12" height="42" rx="6" fill="#8496a8" />
    </>
  ),
  lamp: (
    <>
      <path d="M86 164 68 108l46-40" fill="none" stroke="#2d2a26" strokeWidth="6" strokeLinejoin="round" />
      <circle cx="68" cy="108" r="6" fill="#2d2a26" />
      <path d="m104 48 46 34-40 22a29 29 0 0 1-6-56z" fill="#c2552d" />
      <rect x="56" y="162" width="62" height="9" rx="4" fill="#2d2a26" />
    </>
  ),
  guide: (
    <>
      <path d="m66 48 82 8-9 106-82-8z" fill="#a9beab" />
      <rect x="54" y="42" width="84" height="112" rx="3" fill="#1f4a38" />
      <rect x="66" y="58" width="48" height="7" fill="#f3efe2" />
      <rect x="66" y="71" width="32" height="7" fill="#f3efe2" />
      <circle cx="104" cy="122" r="18" fill="#e3b04b" />
    </>
  ),
}

function ProductArt({ name, className = '' }: { name: ArtName; className?: string }) {
  return (
    <svg viewBox="0 0 200 200" className={`block ${className}`} aria-hidden="true">
      <rect width="200" height="200" fill={ART_BACKGROUND[name]} />
      {ART[name]}
    </svg>
  )
}

const STORE_PRODUCTS: { art: ArtName; name: string; price: string }[] = [
  { art: 'tote', name: 'Canvas tote', price: '₦18,000' },
  { art: 'headphones', name: 'Studio headphones', price: '₦64,000' },
  { art: 'lamp', name: 'Desk lamp', price: '₦32,500' },
  { art: 'guide', name: 'Home styling guide', price: '₦6,000' },
]

export function StorefrontPreview() {
  return (
    <div
      role="img"
      aria-label="Example Shefly storefront, Kora Shop, with four products for sale and two items in the cart"
      className="overflow-hidden rounded-t-[14px] border border-b-0 border-white bg-white text-left shadow-[0_0_0_6px_rgba(255,255,255,0.35)]"
    >
      <div className="grid grid-cols-[1fr_auto_1fr] items-center border-b border-[#ebebeb] bg-[#f9f9f9] px-4 pb-2.5 pt-5">
        <span className="flex gap-1.5">
          {['#f0645a', '#f4bd4f', '#61c454'].map((color) => (
            <span key={color} className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
          ))}
        </span>
        <span className="rounded-[4px] bg-white px-6 py-1 text-[13px] text-[#626262] ring-1 ring-[#ebebeb] sm:px-14">
          kora.shefly.store
        </span>
      </div>

      <div className="flex items-center justify-between border-b border-[#ebebeb] px-5 py-3.5 sm:px-7">
        <span className="text-[17px] font-semibold tracking-[-0.02em]">Kora Shop</span>
        <span className="rounded-[4px] bg-[#181818] px-3.5 py-1.5 text-[13px] font-semibold text-white">Cart 2</span>
      </div>

      <div className="px-5 pb-7 pt-6 sm:px-7">
        <p className="text-[26px] font-semibold leading-tight tracking-[-0.03em] sm:text-[32px]">Kora Shop</p>
        <p className="mt-1 text-sm text-[#626262]">Everyday goods for your home and desk.</p>

        <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {STORE_PRODUCTS.map((product, index) => (
            <div key={product.name} className={index > 1 ? 'hidden sm:block' : ''}>
              <ProductArt name={product.art} className="w-full rounded-[6px]" />
              <p className="mt-3 truncate text-sm font-medium">{product.name}</p>
              <p className="mt-0.5 text-sm font-semibold">{product.price}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function Panel({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className="w-full text-left">
      <div className="overflow-hidden rounded-[10px] border border-[#e2e2e2] bg-white shadow-[0_16px_28px_-14px_rgba(24,24,24,0.16)]">
        {children}
      </div>
    </div>
  )
}

function PanelTitle({ children }: { children: ReactNode }) {
  return <p className="border-b border-[#ebebeb] px-5 py-4 text-base font-semibold tracking-[-0.01em]">{children}</p>
}

function Status({ tone, children }: { tone: 'green' | 'amber' | 'gray'; children: ReactNode }) {
  const tones = {
    green: 'bg-[#d8f3e0] text-[#0c5132]',
    amber: 'bg-[#fdeccb] text-[#6f4400]',
    gray: 'bg-[#ececec] text-[#626262]',
  }
  return (
    <span className={`whitespace-nowrap rounded-[4px] px-2 py-0.5 text-[13px] font-medium ${tones[tone]}`}>
      {children}
    </span>
  )
}

const CATALOG: { art: ArtName; name: string; detail: string; price: string; active: boolean }[] = [
  { art: 'lamp', name: 'Desk lamp', detail: 'Physical, 14 in stock', price: '₦32,500', active: true },
  { art: 'guide', name: 'Home styling guide', detail: 'Digital, 24MB PDF', price: '₦6,000', active: true },
  { art: 'tote', name: 'Canvas tote', detail: 'Physical, 40 in stock', price: '₦18,000', active: false },
]

export function ProductsPreview() {
  return (
    <Panel label="Product list in the Shefly dashboard showing physical and digital products">
      <PanelTitle>Products</PanelTitle>
      <div className="divide-y divide-[#ebebeb]">
        {CATALOG.map((item) => (
          <div key={item.name} className="flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-5">
            <ProductArt name={item.art} className="h-10 w-10 sm:h-12 sm:w-12 shrink-0 rounded-[4px]" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-medium leading-snug">{item.name}</p>
              <p className="text-[13px] text-[#626262]">{item.detail}</p>
            </div>
            <span className="hidden w-16 sm:block">
              <Status tone={item.active ? 'green' : 'gray'}>{item.active ? 'Active' : 'Draft'}</Status>
            </span>
            <span className="w-[72px] shrink-0 text-right text-[15px] font-medium">{item.price}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

const ORDERS: { reference: string; customer: string; total: string; status: string; tone: 'green' | 'amber' | 'gray' }[] =
  [
    { reference: 'SHF-7K3P9Q', customer: 'Amara O.', total: '₦82,000', status: 'Pending', tone: 'amber' },
    { reference: 'SHF-4M8XRT', customer: 'Tunde B.', total: '₦32,500', status: 'Confirmed', tone: 'green' },
    { reference: 'SHF-9WHC2N', customer: 'Zainab M.', total: '₦6,000', status: 'Fulfilled', tone: 'gray' },
  ]

export function OrderPreview() {
  return (
    <Panel label="Order list in the Shefly dashboard with references, totals and statuses">
      <PanelTitle>Orders</PanelTitle>
      <div className="divide-y divide-[#ebebeb]">
        {ORDERS.map((order) => (
          <div key={order.reference} className="flex items-center gap-4 px-5 py-4">
            <div className="min-w-0 flex-1">
              <p className="whitespace-nowrap text-[15px] font-medium">{order.reference}</p>
              <p className="text-[13px] text-[#626262]">{order.customer}</p>
              <span className="mt-1.5 block sm:hidden">
                <Status tone={order.tone}>{order.status}</Status>
              </span>
            </div>
            <span className="hidden w-[88px] sm:block">
              <Status tone={order.tone}>{order.status}</Status>
            </span>
            <span className="w-[72px] shrink-0 text-right text-[15px] font-medium">{order.total}</span>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function DomainPreview() {
  return (
    <Panel label="Domain settings showing a Shefly address and a connected custom domain">
      <PanelTitle>Domains</PanelTitle>
      <div className="divide-y divide-[#ebebeb]">
        {[
          { host: 'kora.shefly.store', detail: 'Your Shefly address' },
          { host: 'shop.kora.com', detail: 'Custom domain' },
        ].map((domain) => (
          <div key={domain.host} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="min-w-0">
              <p className="truncate text-[15px] font-medium">{domain.host}</p>
              <p className="text-[13px] text-[#626262]">{domain.detail}</p>
            </div>
            <Status tone="green">Active</Status>
          </div>
        ))}
      </div>
    </Panel>
  )
}

export function ClaimPreview() {
  return (
    <Panel label="Claiming the address kora.shefly.store for a new shop called Kora Shop">
      <PanelTitle>Claim your storefront</PanelTitle>
      <div className="space-y-3 p-5">
        <div className="rounded-[6px] border border-[#e2e2e2] px-3.5 py-2">
          <p className="text-[12px] text-[#626262]">Store name</p>
          <p className="text-[15px]">Kora Shop</p>
        </div>
        <div className="flex items-center justify-between gap-2 rounded-[6px] border border-[#181818] px-3.5 py-2">
          <div>
            <p className="text-[12px] text-[#626262]">Storefront address</p>
            <p className="text-[15px]">kora</p>
          </div>
          <span className="text-[13px] text-[#626262]">.shefly.store</span>
        </div>
        <p className="text-[13px] font-medium text-[#0c5132]">kora.shefly.store is available</p>
        <p className="rounded-[4px] bg-[#181818] py-3 text-center text-sm text-white">Create storefront</p>
      </div>
    </Panel>
  )
}

export function SharePreview() {
  return (
    <Panel label="A customer's order arriving as a WhatsApp message, with its reference and total">
      <PanelTitle>New order</PanelTitle>
      <div className="space-y-3 bg-[#f9f9f9] p-5">
        <div className="ml-auto max-w-[320px] rounded-[8px] rounded-tr-none bg-[#d8f3e0] p-3.5 text-[14px] leading-[1.5]">
          <p>Hello Kora Shop, I&apos;d like to order:</p>
          <p className="mt-1.5">1 × Canvas tote</p>
          <p>1 × Studio headphones</p>
          <p className="mt-1.5 font-semibold">Total: ₦82,000</p>
          <p className="text-[13px] text-[#4d4d4d]">Order SHF-7K3P9Q</p>
        </div>
        <div className="max-w-[260px] rounded-[8px] rounded-tl-none border border-[#ebebeb] bg-white p-3.5 text-[14px] leading-[1.5]">
          Got it, Amara. We&apos;ll deliver tomorrow.
        </div>
      </div>
    </Panel>
  )
}

const DESIGNS = [
  { name: 'Classic', background: '#ffffff', ink: '#181818', accent: '#1665d8' },
  { name: 'Boutique', background: '#f4ece4', ink: '#4a2f27', accent: '#a65b45' },
  { name: 'Bold', background: '#181818', ink: '#ffffff', accent: '#f4bd4f' },
  { name: 'Fresh', background: '#e6f3e8', ink: '#1f4a38', accent: '#3f8f5f' },
]

export function DesignPreview() {
  return (
    <Panel label="Store design page with ready-made designs to choose from">
      <PanelTitle>Store design</PanelTitle>
      <div className="grid grid-cols-2 gap-3 p-4 sm:p-5">
        {DESIGNS.map((design, index) => (
          <div key={design.name}>
            <div
              className={`rounded-[6px] p-3 ${index === 1 ? 'ring-2 ring-[#181818] ring-offset-2' : 'ring-1 ring-[#e2e2e2]'}`}
              style={{ backgroundColor: design.background, color: design.ink }}
            >
              <span className="block h-1.5 w-10 rounded-full bg-current opacity-80" />
              <span className="mt-1.5 block h-1 w-16 rounded-full bg-current opacity-30" />
              <span className="mt-2.5 block h-2.5 w-8 rounded-[2px]" style={{ backgroundColor: design.accent }} />
              <span className="mt-3 grid grid-cols-3 gap-1">
                {[0, 1, 2].map((tile) => (
                  <span key={tile} className="h-6 rounded-[2px] bg-current opacity-[0.12]" />
                ))}
              </span>
            </div>
            <p className="mt-2 text-[13px] text-[#626262]">{design.name}</p>
          </div>
        ))}
      </div>
    </Panel>
  )
}
