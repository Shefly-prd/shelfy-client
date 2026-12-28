import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, MouseEvent, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { PhoneInput } from '../components/PhoneInput'
import { QuantityStepper } from '../components/QuantityStepper'
import { ProductDetail } from '../components/ProductDetail'
import { Select } from '../components/Select'
import { SkeletonImage } from '../components/SkeletonImage'
import { NO_FILTER } from '../components/storefront/ProductFilters'
import { CONTAINER, Notice, ProductsSkeleton, STORE_BUTTON, StoreFooter, StoreHeader, StoreSections } from '../components/storefront/StoreLayout'
import { PRIMARY_BUTTON } from '../components/ui'
import { loadUnpaidOrder, saveUnpaidOrder, UnpaidOrder, UsdcPayment } from '../components/UsdcPayment'
import { goToMoneyMoves, loadMoneyMovesOrder, MoneyMovesOrder, MoneyMovesPayment, saveMoneyMovesOrder } from '../payments/MoneyMovesPayment'
import { ApiResponseError, getPublicStorefront, placeStorefrontOrder, PublicProduct, PublicStore, trackShopEvent } from '../lib/api'
import { buildTemplate, themeStyle } from '../lib/design'
import { formatMoney } from '../lib/money'
import { EMPTY_PHONE, PhoneValue, toInternational } from '../lib/phone'
import { NIGERIAN_STATES } from '../lib/states'
import { displayStoreName } from '../lib/storeName'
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

import { PaidDownloads } from '../components/PaidDownloads'

type OrderResult = { reference: string; whatsappUrl: string | null; paid?: boolean; token?: string }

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
  const [filter, setFilter] = useState(NO_FILTER)
  // Set when Money Moves has just sent the shopper back.
  const [returned] = useState(() => new URLSearchParams(window.location.search).get('paid_order'))
  const [cartOpen, setCartOpen] = useState(!!returned)
  const [store, setStore] = useState<PublicStore | null>(null)
  const [products, setProducts] = useState<PublicProduct[]>([])
  const [loading, setLoading] = useState(true)
  const [failure, setFailure] = useState<'not-found' | 'unreachable' | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [updatingPrices, setUpdatingPrices] = useState(false)
  const [cart, setCart] = useState<CartLine[]>([])
  const [phone, setPhone] = useState<PhoneValue>(EMPTY_PHONE)
  const [deliveryState, setDeliveryState] = useState('')
  const [serviceAt, setServiceAt] = useState<'customer' | 'shop'>('customer')
  const [stateMissing, setStateMissing] = useState(false)
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<OrderResult | null>(null)
  const [unpaid, setUnpaidState] = useState<UnpaidOrder | null>(() => loadUnpaidOrder(subdomain))

  const setUnpaid = (order: UnpaidOrder | null) => {
    setUnpaidState(order)
    saveUnpaidOrder(subdomain, order)
  }

  const [nairaOrder, setNairaOrderState] = useState<MoneyMovesOrder | null>(() => loadMoneyMovesOrder(subdomain, returned))
  const setNairaOrder = (order: MoneyMovesOrder | null) => {
    setNairaOrderState(order)
    saveMoneyMovesOrder(subdomain, order)
  }

  // Refreshing or sharing the page shouldn't look like coming back from paying.
  useEffect(() => {
    if (returned) window.history.replaceState(window.history.state, '', window.location.pathname)
  }, [returned])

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

  const loaded = store !== null
  useEffect(() => {
    if (loaded) trackShopEvent(subdomain, { event: 'view' })
  }, [subdomain, loaded, productSlug])

  // Every WhatsApp link on the page, the cart's included.
  const countWhatsApp = (event: MouseEvent) => {
    if ((event.target as Element).closest?.('a[href^="https://wa.me/"]')) trackShopEvent(subdomain, { event: 'click', target: 'whatsapp' })
  }

  const product = products.find((p) => p.slug === productSlug || p.id === productSlug)

  useEffect(() => {
    const previous = document.title
    document.title = store ? `${product ? `${product.name} | ` : ''}${displayStoreName(store.name)}${store.branding === false ? '' : ' | Shefly'}` : 'Storefront | Shefly'
    return () => {
      document.title = previous
    }
  }, [store, product])

  const currency = store?.currency || 'NGN'
  const paidOnline = currency === 'USDC' || !!store?.moneymoves_mode
  const money = (amount: number) => formatMoney(amount, currency)

  const addToCart = (product: PublicProduct, quantity = 1) => {
    trackShopEvent(subdomain, { event: 'click', target: 'cart' })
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

  /** New prices in the list and the cart, keeping what the shopper typed. */
  const refreshPrices = async () => {
    const data = await getPublicStorefront(subdomain).catch(() => null)
    if (!data) return
    setStore(data.store)
    setProducts(data.products)
    setCart((prev) => prev.map((line) => ({ ...line, product: data.products.find((p) => p.id === line.product.id) ?? line.product })))
  }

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
        service_at: choices.length > 0 ? serviceAt : undefined,
        currency,
        expected_total_kobo: total,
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
          token: data.token,
          savedAt: Date.now(),
        })
      }
      if (data.moneymoves) {
        const { token, amount_kobo, mode } = data.moneymoves
        const { reference } = data.order
        setNairaOrder({
          reference,
          total: formatMoney(amount_kobo, 'NGN'),
          token,
          test: mode === 'test',
          whatsappUrl: data.whatsapp_url,
          savedAt: Date.now(),
        })
        try {
          await goToMoneyMoves(subdomain, reference, token)
          return
        } catch (err) {
          // The order exists. Either the shop arranges payment, or the Pay button is there to try again.
          if (err instanceof ApiResponseError && err.code === 'ARRANGE_WITH_SHOP') setNairaOrder(null)
          throw err
        }
      }
      toast.success(`Order ${data.order.reference} created.${data.payment ? ' Now pay for it.' : ''}`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not place order.')
      if (err instanceof ApiResponseError && err.code === 'PRICES_CHANGED') await refreshPrices()
    } finally {
      setSending(false)
    }
  }

  const count = cart.reduce((sum, line) => sum + line.quantity, 0)
  const total = cart.reduce((sum, line) => sum + line.product.price_kobo * line.quantity, 0)

  // Services happen where the seller says, or where the customer picks.
  const services = cart.map((line) => line.product).filter((p) => p.type === 'service')
  const choices = services.filter((p) => p.service_location === 'both')
  const atShop = services.filter((p) => p.service_location === 'shop' || (p.service_location === 'both' && serviceAt === 'shop'))
  const hasPhysical = cart.some((line) => line.product.type === 'physical')
  const needsDelivery = hasPhysical || services.length > atShop.length

  // Shops without a saved design get the standard look.
  const design = store?.design || buildTemplate('classic', store?.name || '')

  return (
    <div onClickCapture={countWhatsApp} style={themeStyle(design.theme)} className="storefront min-h-dvh flex flex-col bg-[var(--sf-bg)] text-[color:var(--sf-text)]">
      <StoreHeader
        store={store}
        loading={loading}
        homeHref={homeHref}
        announcement={store ? design.announcement : ''}
        count={count}
        onCart={() => setCartOpen(true)}
      />

      {store && !productSlug ? (
        <main className="flex-1">
          <StoreSections
            store={store}
            products={products}
            updatingPrices={updatingPrices}
            design={design}
            homeHref={homeHref}
            onAdd={addToCart}
            filter={filter}
            onFilter={setFilter}
            onOpenProduct={() => {
              listScroll.current = window.scrollY
              trackShopEvent(subdomain, { event: 'click', target: 'product' })
            }}
          />
        </main>
      ) : (
        <main className={`${CONTAINER} flex-1 py-6 sm:py-8`}>
          {loading && <ProductsSkeleton />}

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
                  className={`${STORE_BUTTON} tap px-4 py-2 text-xs`}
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
                <Link to={homeHref} className={`${STORE_BUTTON} tap px-4 py-2 text-xs`}>
                  See all products
                </Link>
              </p>
            </>
          )}
        </main>
      )}

      <StoreFooter store={store} footer={design.footer} />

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
                      token: unpaid.token,
                    }))
                    setUnpaid(null)
                    toast.success(`Order ${unpaid.reference} is paid. Thank you!`)
                  }}
                />
              )}

              {nairaOrder && (
                <MoneyMovesPayment
                  key={nairaOrder.reference}
                  subdomain={subdomain}
                  order={nairaOrder}
                  confirming={nairaOrder.reference === returned}
                  onPaid={() => {
                    setResult({ reference: nairaOrder.reference, whatsappUrl: nairaOrder.whatsappUrl, paid: true, token: nairaOrder.token })
                    setNairaOrder(null)
                    toast.success(`Order ${nairaOrder.reference} is paid. Thank you!`)
                  }}
                  onArrange={() => {
                    setResult({ reference: nairaOrder.reference, whatsappUrl: nairaOrder.whatsappUrl })
                    setNairaOrder(null)
                  }}
                  onDismiss={() => {
                    setNairaOrder(null)
                    setResult(null)
                  }}
                />
              )}

              {result && result.reference !== unpaid?.reference && result.reference !== nairaOrder?.reference && (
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
                  {result.paid && result.token && (
                    <PaidDownloads subdomain={subdomain} reference={result.reference} token={result.token} />
                  )}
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
                !result && !unpaid && !nairaOrder && <p className="py-12 text-center text-sm text-gray-500">Your cart is empty.</p>
              ) : (
                <>
                  <ul className="divide-y divide-gray-100">
                    {cart.map(({ product, quantity }) => (
                      <li key={product.id} className="flex items-center gap-3 py-3 first:pt-0">
                        <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-md border border-gray-200 bg-gray-50">
                          {product.images[0] ? (
                            <SkeletonImage src={product.images[0].url} className="h-full w-full" />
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
                    {choices.length > 0 && (
                      <fieldset>
                        <legend className="pt-1 text-sm font-bold">Where do you want the service?</legend>
                        <div className="mt-2 space-y-2">
                          {([['customer', 'At my place'], ['shop', 'At the shop’s address']] as const).map(([at, label]) => (
                            <label key={at} className="tap flex cursor-pointer items-center gap-2.5 rounded-lg border border-gray-300 px-3 py-2 text-sm has-[:checked]:border-gray-900">
                              <input
                                type="radio"
                                name="service_at"
                                checked={serviceAt === at}
                                onChange={() => setServiceAt(at)}
                                className="accent-[#16181d]"
                              />
                              {label}
                            </label>
                          ))}
                        </div>
                      </fieldset>
                    )}
                    {atShop.length > 0 && (
                      <div className="rounded-lg bg-gray-50 px-3 py-2.5 text-xs text-gray-700">
                        {atShop.map((p) => (
                          <p key={p.id} className="break-words">
                            <span className="font-semibold">{p.name}:</span> {p.service_address}
                          </p>
                        ))}
                      </div>
                    )}
                    {needsDelivery && (
                      <fieldset className="space-y-4">
                        <legend className="pt-1 text-sm font-bold">{hasPhysical ? 'Delivery address' : 'Your address'}</legend>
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
