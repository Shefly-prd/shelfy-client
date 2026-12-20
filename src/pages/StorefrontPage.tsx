import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PhoneInput } from '../components/PhoneInput'
import { QuantityStepper } from '../components/QuantityStepper'
import { ProductDetail } from '../components/ProductDetail'
import { Select } from '../components/Select'
import { PRIMARY_BUTTON } from '../components/ui'
import { loadUnpaidOrder, saveUnpaidOrder, UnpaidOrder, UsdcPayment } from '../components/UsdcPayment'
import { ApiResponseError, getPublicStorefront, placeStorefrontOrder, PublicProduct, PublicStore } from '../lib/api'
import { formatMoney } from '../lib/money'
import { EMPTY_PHONE, PhoneValue, toInternational } from '../lib/phone'
import { NIGERIAN_STATES } from '../lib/states'
import { ignoreToasts, toast } from '../lib/toast'

interface CartLine {
  product: PublicProduct
  quantity: number
}

// Same field styles as the seller dashboard.
const FIELD =
  'tap w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-gray-900 focus:outline-none'
const LABEL = 'block text-xs font-semibold text-gray-800 mb-1.5'
const STATE_OPTIONS = NIGERIAN_STATES.map((state) => ({ value: state, label: state }))
const CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6'

type OrderResult = { reference: string; whatsappUrl: string | null; paid?: boolean }

/** The shop page on a shop's own address, e.g. https://kora.shefly.store or its custom domain. */
export function ShopHostStorefront() {
  return <Storefront subdomain={null} />
}

/** The same page by name, at /store/:subdomain in the seller app. */
export default function StorefrontPage() {
  const subdomain = (useParams().subdomain || '').toLowerCase()
  // Keyed so that moving to another shop starts with a fresh cart.
  return <Storefront key={subdomain} subdomain={subdomain} />
}

function Storefront({ subdomain }: { subdomain: string | null }) {
  const homeHref = subdomain === null ? '/' : `/store/${subdomain}`
  // Same component for every address on the shop, so the cart survives moving between pages.
  const productSlug = useParams()['*']?.match(/^p\/([^/]+)\/?$/)?.[1]
  const listScroll = useRef(0)
  const [cartOpen, setCartOpen] = useState(false)
  const [logoFailed, setLogoFailed] = useState(false)
  const [store, setStore] = useState<PublicStore | null>(null)
  const [products, setProducts] = useState<PublicProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState<'not-found' | 'unreachable' | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [updatingPrices, setUpdatingPrices] = useState(false)
  const [cart, setCart] = useState<CartLine[]>([])
  const [phone, setPhone] = useState<PhoneValue>(EMPTY_PHONE)
  const [deliveryState, setDeliveryState] = useState('')
  const [stateMissing, setStateMissing] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<OrderResult | null>(null)
  const [unpaid, setUnpaidState] = useState<UnpaidOrder | null>(() => loadUnpaidOrder(subdomain))

  const setUnpaid = (order: UnpaidOrder | null) => {
    setUnpaidState(order)
    saveUnpaidOrder(subdomain, order)
  }

  useEffect(() => {
    let cancelled = false
    const load = async () => {
      setLoading(true)
      setFailure(null)
      try {
        const data = await getPublicStorefront(subdomain)
        if (cancelled) return
        setStore(data.store)
        setProducts(data.products)
        setUpdatingPrices(!!data.updating_prices)
      } catch (err) {
        if (!cancelled) setFailure(err instanceof ApiResponseError && err.status === 404 ? 'not-found' : 'unreachable')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [subdomain, attempt])

  // Open products at the top; go back to where the shopper was in the list.
  useLayoutEffect(() => {
    window.scrollTo({ top: productSlug ? 0 : listScroll.current, behavior: 'instant' })
  }, [productSlug])

  const product = products.find((p) => p.slug === productSlug || p.id === productSlug)

  useEffect(() => {
    const previous = document.title
    document.title = store ? `${product ? `${product.name} | ` : ''}${store.name} | Shefly` : 'Storefront | Shefly'
    return () => {
      document.title = previous
    }
  }, [store, product])

  const currency = store?.currency || 'NGN'
  const paidOnline = currency === 'USDC'
  const money = (amount: number) => formatMoney(amount, currency)

  const addToCart = (product: PublicProduct, quantity = 1) => {
    setResult(null)
    setCart((prev) =>
      prev.some((line) => line.product.id === product.id)
        ? prev.map((line) => (line.product.id === product.id ? { ...line, quantity: line.quantity + quantity } : line))
        : [...prev, { product, quantity }],
    )
  }

  const changeQuantity = (id: string, delta: number) =>
    setCart((prev) =>
      prev
        .map((line) => (line.product.id === id ? { ...line, quantity: line.quantity + delta } : line))
        .filter((line) => line.quantity > 0),
    )

  const handleOrder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    const value = (name: string) => String(form.get(name) || '')
    // The dropdown isn't a native field, so the browser doesn't check it.
    if (needsDelivery && !deliveryState) {
      setStateMissing(true)
      document.getElementById('order-state')?.focus()
      return
    }
    setSending(true)
    setResult(null)
    try {
      const data = await placeStorefrontOrder(subdomain, {
        customer_name: value('customer_name'),
        customer_phone: toInternational(phone),
        customer_email: value('customer_email'),
        delivery_address: value('delivery_address') || undefined,
        delivery_city: value('delivery_city') || undefined,
        delivery_state: (needsDelivery && deliveryState) || undefined,
        delivery_landmark: value('delivery_landmark') || undefined,
        note: value('note') || undefined,
        currency,
        items: cart.map((line) => ({ product_id: line.product.id, quantity: line.quantity })),
      })
      setCart([]) // also unmounts the form, which clears its fields
      setPhone(EMPTY_PHONE)
      setDeliveryState('')
      setResult({ reference: data.order.reference, whatsappUrl: data.whatsapp_url })
      if (data.payment) {
        setUnpaid({
          reference: data.order.reference,
          total: formatMoney(data.order.total_kobo, data.order.currency),
          payment: data.payment,
          savedAt: Date.now(),
        })
      }
      toast.success(`Order ${data.order.reference} created.${data.payment ? ' Now pay for it.' : ''}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not place order.')
    } finally {
      setSending(false)
    }
  }

  const count = cart.reduce((sum, line) => sum + line.quantity, 0)
  const total = cart.reduce((sum, line) => sum + line.product.price_kobo * line.quantity, 0)

  const needsDelivery = cart.some((line) => line.product.type === 'physical')

  return (
    <div className="min-h-dvh flex flex-col bg-[#f1f2f4] text-[#111317]">
      <header className="sticky top-0 z-20 border-b border-gray-200 bg-white">
        <div className="flex h-14 w-full items-center justify-between gap-4 px-4 sm:px-6">
          <Link to={homeHref} className="flex min-w-0 items-center gap-2.5">
            {store?.logo_url && !logoFailed && (
              <img
                src={store.logo_url}
                alt=""
                onError={() => setLogoFailed(true)}
                className="h-8 max-w-[140px] shrink-0 object-contain"
              />
            )}
            <span className="truncate text-sm font-bold">{store?.name || 'Shefly'}</span>
          </Link>
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
            className={`${PRIMARY_BUTTON} tap shrink-0 px-3.5 py-2 text-xs`}
          >
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
              shopping_bag
            </span>
            Cart
            {count > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-white px-1.5 text-[11px] font-bold text-[#111317]">
                {count}
              </span>
            )}
          </button>
        </div>
      </header>

      <main className={`${CONTAINER} flex-1 py-6 sm:py-8`}>
        {loading && <p className="py-16 text-center text-sm text-gray-500">Loading products…</p>}

        {failure === 'not-found' && (
          <Notice icon="storefront" title="This store isn't available" role="alert">
            Check the address, or try again later.
          </Notice>
        )}

        {failure === 'unreachable' && (
          <>
            <Notice icon="cloud_off" title="We couldn't load this shop" role="alert">
              Check your internet connection, then try again.
            </Notice>
            <p className="mt-4 text-center">
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className={`${PRIMARY_BUTTON} tap px-4 py-2 text-xs`}
              >
                Try again
              </button>
            </p>
          </>
        )}

        {store && productSlug && product && (
          <ProductDetail
            key={product.id}
            product={product}
            price={money(product.price_kobo)}
            inCart={cart.find((line) => line.product.id === product.id)?.quantity || 0}
            homeHref={homeHref}
            onAdd={(quantity) => addToCart(product, quantity)}
          />
        )}

        {store && productSlug && !product && (
          <>
            <Notice icon="sell" title="This product isn't available">
              It may have been removed or the link may be wrong.
            </Notice>
            <p className="mt-4 text-center">
              <Link to={homeHref} className={`${PRIMARY_BUTTON} tap px-4 py-2 text-xs`}>
                See all products
              </Link>
            </p>
          </>
        )}

        {store && !productSlug && (
          <>
            <h1 className="text-xl font-bold">Products</h1>
            <p className="mt-1 max-w-2xl whitespace-pre-line text-xs sm:text-sm leading-relaxed text-gray-500">
              {store.description || (paidOnline ? 'Browse our latest products and pay with USDC.' : 'Browse our latest products and place your order on WhatsApp.')}
            </p>
            {products.length === 0 ? (
              <div className="mt-6">
                {updatingPrices ? (
                  <Notice icon="sell" title="Prices are being updated">
                    This shop's products will be back shortly. Please check again soon.
                  </Notice>
                ) : (
                  <Notice icon="sell" title="No products yet">
                    New products will show here. Please check back soon.
                  </Notice>
                )}
              </div>
            ) : (
              <ul className="mt-6 grid auto-rows-fr grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
                {products.map((product) => (
                  <li
                    key={product.id}
                    className="relative flex flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white transition hover:border-gray-300"
                  >
                    <div className="relative flex aspect-[4/3] items-center justify-center overflow-hidden border-b border-gray-100 bg-gray-100">
                      {product.images[0] ? (
                        <img
                          src={product.images[0].url}
                          alt=""
                          loading="lazy"
                          className={`absolute inset-0 h-full w-full object-cover ${product.in_stock ? '' : 'opacity-60'}`}
                        />
                      ) : (
                        <span className="material-symbols-rounded text-[32px] text-gray-300" aria-hidden="true">
                          image
                        </span>
                      )}
                      {!product.in_stock && (
                        <span className="absolute left-2 top-2 rounded-full bg-[#16181d] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                          Sold out
                        </span>
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <h2 title={product.name} className="line-clamp-1 break-all text-sm font-semibold leading-snug">
                        {/* The link covers the whole card; the cart button sits above it. */}
                        <Link
                          to={`${homeHref === '/' ? '' : homeHref}/p/${product.slug}`}
                          onClick={() => {
                            listScroll.current = window.scrollY
                          }}
                          className="after:absolute after:inset-0 after:rounded-2xl focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-gray-900"
                        >
                          {product.name}
                        </Link>
                      </h2>
                      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
                        <p className="text-sm font-bold">{money(product.price_kobo)}</p>
                        <button
                          type="button"
                          disabled={!product.in_stock}
                          onClick={() => addToCart(product)}
                          aria-label={product.in_stock ? `Add ${product.name} to cart` : `${product.name} is sold out`}
                          className="tap relative z-10 w-full rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs sm:w-auto font-semibold text-gray-800 transition hover:bg-gray-50 disabled:border-gray-200 disabled:bg-gray-100 disabled:text-gray-500"
                        >
                          {product.in_stock ? 'Add to cart' : 'Sold out'}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </main>

      <footer className="border-t border-gray-200 bg-white">
        <p className={`${CONTAINER} py-4 text-center text-xs text-gray-500`}>Powered by Shefly</p>
      </footer>

      <Dialog.Root open={cartOpen} onOpenChange={setCartOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            onInteractOutside={ignoreToasts}
            className="slide-over fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col bg-white text-[#111317] shadow-2xl focus:outline-none"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-gray-200 px-4 sm:px-6">
              <Dialog.Title className="text-base font-bold">Your order</Dialog.Title>
              <Dialog.Close
                aria-label="Close cart"
                className="tap inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gray-300 bg-white text-gray-700 transition hover:bg-gray-50"
              >
                <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                  close
                </span>
              </Dialog.Close>
            </div>

            <div className="flex-1 overflow-y-auto px-4 py-5 sm:px-6">
              {unpaid && (
                <UsdcPayment
                  key={unpaid.reference}
                  subdomain={subdomain}
                  order={unpaid}
                  onChange={setUnpaid}
                  onDismiss={() => {
                    setUnpaid(null)
                    setResult(null)
                  }}
                  onPaid={() => {
                    setResult((prev) => ({
                      reference: unpaid.reference,
                      whatsappUrl: prev?.reference === unpaid.reference ? prev.whatsappUrl : null,
                      paid: true,
                    }))
                    setUnpaid(null)
                    toast.success(`Order ${unpaid.reference} is paid. Thank you!`)
                  }}
                />
              )}

              {result && result.reference !== unpaid?.reference && (
                <div
                  className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm"
                >
                  <p className="font-semibold">
                    Order {result.reference}
                    {result.paid && (
                      <span className="ml-2 rounded-full bg-[#cdfee1] px-2.5 py-0.5 text-xs font-semibold text-[#0c5132]">
                        Paid
                      </span>
                    )}
                  </p>
                  {result.whatsappUrl ? (
                    <>
                      <p className="mt-1 text-xs">{result.paid
                          ? 'Tell the store on WhatsApp so they can get it ready.'
                          : 'Send it to the store on WhatsApp to finish your order.'}</p>
                      <a
                        href={result.whatsappUrl}
                        target="_blank"
                        rel="noopener"
                        className={`${PRIMARY_BUTTON} tap mt-3 w-full px-4 py-2.5 text-sm`}
                      >
                        Continue on WhatsApp
                      </a>
                    </>
                  ) : (
                    <p className="mt-1 text-xs">The store will contact you shortly.</p>
                  )}
                </div>
              )}

              {cart.length === 0 ? (
                !result && !unpaid && <p className="py-12 text-center text-sm text-gray-500">Your cart is empty.</p>
              ) : (
                <>
                  <ul className="divide-y divide-gray-100">
                    {cart.map(({ product, quantity }) => (
                      <li key={product.id} className="flex items-center gap-3 py-3 first:pt-0">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                          {product.images[0] ? (
                            <img src={product.images[0].url} alt="" className="h-full w-full object-cover" />
                          ) : (
                            <span className="material-symbols-rounded text-[18px] text-gray-300" aria-hidden="true">
                              image
                            </span>
                          )}
                        </span>
                        <div className="min-w-0 flex-1">
                          <p className="break-words text-sm font-semibold leading-snug">{product.name}</p>
                          <p className="mt-0.5 text-xs text-gray-500">{money(product.price_kobo)} each</p>
                        </div>
                        <QuantityStepper
                          name={product.name}
                          quantity={quantity}
                          onChange={(delta) => changeQuantity(product.id, delta)}
                        />
                      </li>
                    ))}
                  </ul>

                  <div className="flex items-center justify-between border-t border-gray-200 py-4 text-sm font-bold">
                    <span>Total</span>
                    <span>{money(total)}</span>
                  </div>

                  <form onSubmit={(event) => void handleOrder(event)} className="space-y-4 border-t border-gray-200 pt-5">
                    <div>
                      <label htmlFor="order-name" className={LABEL}>
                        Name
                      </label>
                      <input id="order-name" name="customer_name" required maxLength={100} autoComplete="name" className={FIELD} />
                    </div>
                    <div>
                      <label htmlFor="order-phone" className={LABEL}>
                        Phone number
                      </label>
                      <PhoneInput
                        id="order-phone"
                        required
                        value={phone}
                        onChange={setPhone}
                        className="tap w-full rounded-lg border border-gray-300 px-3 py-2 focus-within:border-gray-900"
                      />
                    </div>
                    <div>
                      <label htmlFor="order-email" className={LABEL}>
                        Email address
                      </label>
                      <input
                        id="order-email"
                        name="customer_email"
                        type="email"
                        required
                        maxLength={254}
                        autoComplete="email"
                        placeholder="you@example.com"
                        className={FIELD}
                      />
                    </div>
                    {needsDelivery && (
                      <fieldset className="space-y-4">
                        <legend className="pt-1 text-sm font-bold">Delivery address</legend>
                        <div>
                          <label htmlFor="order-address" className={LABEL}>
                            Street address
                          </label>
                          <input
                            id="order-address"
                            name="delivery_address"
                            required
                            maxLength={500}
                            autoComplete="street-address"
                            placeholder="House number and street"
                            className={FIELD}
                          />
                        </div>
                        <div>
                          <label htmlFor="order-city" className={LABEL}>
                            City or town
                          </label>
                          <input
                            id="order-city"
                            name="delivery_city"
                            required
                            maxLength={100}
                            autoComplete="address-level2"
                            placeholder="Ikeja"
                            className={FIELD}
                          />
                        </div>
                        <div>
                          <label htmlFor="order-state" className={LABEL}>
                            State
                          </label>
                          <Select
                            id="order-state"
                            label="State"
                            value={deliveryState}
                            options={STATE_OPTIONS}
                            onChange={(state) => {
                              setDeliveryState(state)
                              setStateMissing(false)
                            }}
                            searchable
                            display={deliveryState || 'Choose your state'}
                            className={`tap w-full rounded-lg border bg-white px-3 py-2 text-sm ${
                              stateMissing ? 'border-red-600' : 'border-gray-300'
                            } ${deliveryState ? 'text-gray-900' : 'text-gray-500'}`}
                          />
                          {stateMissing && (
                            <p role="alert" className="mt-1.5 text-xs font-medium text-red-700">
                              Choose your state.
                            </p>
                          )}
                        </div>
                        <div>
                          <label htmlFor="order-landmark" className={LABEL}>
                            Landmark or directions (optional)
                          </label>
                          <input
                            id="order-landmark"
                            name="delivery_landmark"
                            maxLength={300}
                            autoComplete="off"
                            placeholder="A well-known place nearby"
                            className={FIELD}
                          />
                        </div>
                      </fieldset>
                    )}
                    <div>
                      <label htmlFor="order-note" className={LABEL}>
                        Note (optional)
                      </label>
                      <textarea id="order-note" name="note" rows={2} maxLength={500} className={`${FIELD} resize-y`} />
                    </div>
                    <button type="submit" disabled={sending} className={`${PRIMARY_BUTTON} tap w-full px-4 py-2.5 text-sm`}>
                      {sending ? 'Sending…' : paidOnline ? 'Continue to payment' : 'Place order'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </div>
  )
}

function Notice({ icon, title, role, children }: { icon: string; title: string; role?: 'alert'; children: ReactNode }) {
  return (
    <div role={role} className="rounded-2xl border border-gray-200 bg-white p-12 text-center">
      <span className="material-symbols-rounded text-[40px] text-gray-400" aria-hidden="true">
        {icon}
      </span>
      <h2 className="mt-3 text-base font-bold">{title}</h2>
      <p className="mt-1 text-xs text-gray-500">{children}</p>
    </div>
  )
}
