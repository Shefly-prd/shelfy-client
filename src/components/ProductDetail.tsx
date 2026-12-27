import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { PublicProduct } from '../lib/api'
import { QuantityStepper } from './QuantityStepper'
import { SkeletonImage } from './SkeletonImage'
import { CARD, STORE_BUTTON } from './storefront/StoreLayout'

interface ProductDetailProps {
  product: PublicProduct
  price: string
  inCart: number
  homeHref: string
  onAdd: (quantity: number) => void
}

/** One product on the storefront, at /p/<slug>. */
export function ProductDetail({ product, price, inCart, homeHref, onAdd }: ProductDetailProps) {
  const [quantity, setQuantity] = useState(1)
  const max = product.stock === null ? 99 : Math.max(1, product.stock - inCart)

  const handleAdd = () => {
    onAdd(quantity)
    setQuantity(1)
  }

  const isService = product.type === 'service'
  const place = product.service_location
  const stockLabel = !product.in_stock
    ? 'Sold out'
    : isService
      ? 'Available'
    : product.stock !== null && product.stock <= 5
      ? `Only ${product.stock} left`
      : 'In stock'

  return (
    <article>
      <Link
        to={homeHref}
        className="tap -ml-1 inline-flex items-center gap-1 text-xs font-semibold text-[color:var(--sf-muted)] hover:text-[color:var(--sf-text)]"
      >
        <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
          arrow_back
        </span>
        {isService ? 'Back to the shop' : 'All products'}
      </Link>

      <div className="mt-2 grid gap-5 sm:mt-3 sm:grid-cols-2 lg:gap-8">
        <Gallery images={product.images} name={product.name} />

        <div className="min-w-0">
          <h1 className="break-words text-xl font-bold leading-snug">{product.name}</h1>
          <p className="mt-2 text-lg font-bold">{price}</p>
          <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-semibold">
            <span
              className={`rounded-full px-2.5 py-0.5 ${
                product.in_stock ? 'bg-[#cdfee1] text-[#0c5132]' : 'bg-[#16181d] text-white'
              }`}
            >
              {stockLabel}
            </span>
            {product.type === 'digital' && (
              <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-gray-700">Digital download</span>
            )}
            {product.type === 'service' && (
              <span className="rounded-full bg-gray-200 px-2.5 py-0.5 text-gray-700">Service</span>
            )}
          </div>

          <div className="mt-5 flex items-stretch gap-3">
            {product.in_stock && (
              <QuantityStepper
                name={product.name}
                quantity={quantity}
                min={1}
                max={max}
                onChange={(delta) => setQuantity((prev) => prev + delta)}
              />
            )}
            <button
              type="button"
              disabled={!product.in_stock}
              onClick={handleAdd}
              className={`${STORE_BUTTON} tap flex-1 px-4 py-2.5 text-sm sm:w-44 sm:flex-none`}
            >
              {product.in_stock ? 'Add to cart' : 'Sold out'}
            </button>
          </div>
          <p aria-live="polite" className="mt-2 min-h-4 text-xs text-[color:var(--sf-muted)]">
            {inCart > 0 && `${inCart} in your cart`}
          </p>

          {isService && (
            <p className="text-sm">
              <span className="font-semibold">Where: </span>
              {place === 'shop' ? product.service_address : place === 'both' ? `at your place, or at ${product.service_address}` : 'at your place'}
            </p>
          )}

          {product.description && (
            <section className={`${CARD} mt-4 p-4 sm:p-5`}>
              <h2 className="text-sm font-semibold">Description</h2>
              <p className="mt-2 whitespace-pre-line break-words text-sm leading-relaxed text-[color:var(--sf-muted)]">
                {product.description}
              </p>
            </section>
          )}
        </div>
      </div>
    </article>
  )
}

/** The frame is always the same square; photos of any shape fit inside it. Swipe between images on touch screens; pick a thumbnail on larger ones. */
function Gallery({ images, name }: { images: PublicProduct['images']; name: string }) {
  const stripRef = useRef<HTMLDivElement>(null)
  const [current, setCurrent] = useState(0)

  const show = (index: number) => {
    const strip = stripRef.current
    if (!strip) return
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    strip.scrollTo({ left: index * strip.clientWidth, behavior: calm ? 'instant' : 'smooth' })
  }

  if (images.length === 0) {
    return (
      <div className="flex aspect-square items-center justify-center rounded-2xl border border-gray-200 bg-gray-200">
        <span className="material-symbols-rounded text-[40px] text-gray-400" aria-hidden="true">
          image
        </span>
      </div>
    )
  }

  return (
    <div className="min-w-0">
      <div className="relative aspect-square w-full overflow-hidden rounded-2xl border border-gray-200 bg-gray-200">
        <div
          ref={stripRef}
          role="group"
          aria-label={`Images of ${name}`}
          tabIndex={images.length > 1 ? 0 : undefined}
          onScroll={(event) => {
            const { scrollLeft, clientWidth } = event.currentTarget
            setCurrent(Math.round(scrollLeft / clientWidth))
          }}
          className="no-scrollbar absolute inset-0 flex snap-x snap-mandatory overflow-x-auto focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-gray-400"
        >
          {images.map((image, index) => (
            <SkeletonImage
              key={image.id}
              src={image.url}
              alt={images.length > 1 ? `${name}, image ${index + 1} of ${images.length}` : name}
              lazy={index > 0}
              className="h-full w-full shrink-0 snap-center"
              imageClass="object-contain"
            />
          ))}
        </div>
        {images.length > 1 && (
          <span
            aria-hidden="true"
            className="absolute bottom-3 right-3 rounded-full bg-black/60 px-2.5 py-0.5 text-[11px] font-semibold text-white sm:hidden"
          >
            {current + 1} / {images.length}
          </span>
        )}
      </div>

      {images.length > 1 && (
        <div className="mt-3 hidden flex-wrap gap-2 sm:flex">
          {images.map((image, index) => (
            <button
              key={image.id}
              type="button"
              onClick={() => show(index)}
              aria-label={`Show image ${index + 1}`}
              aria-current={current === index}
              className={`h-16 w-16 overflow-hidden shrink-0 rounded-lg border-2 bg-gray-200 transition ${
                current === index ? 'border-[#16181d]' : 'border-gray-200 hover:border-gray-400'
              }`}
            >
              <SkeletonImage src={image.url} className="h-full w-full" imageClass="object-contain" />
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
