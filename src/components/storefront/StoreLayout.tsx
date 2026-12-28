import { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { designImageUrl, PublicProduct, PublicStore } from '../../lib/api'
import { filledItems, isEmptySection, isFullWidthHero, safeUrl, Section, SECTION_INFO, StoreDesign } from '../../lib/design'
import { formatMoney } from '../../lib/money'
import { displayStoreName } from '../../lib/storeName'
import { SKELETON, SkeletonImage } from '../SkeletonImage'
import { StoreLogo } from '../StoreLogo'
import { AddItem, EditImage, EditText, RemoveItem, useEditing } from './edit'
import { canFilter, filterProducts, isFiltering, NO_FILTER, ProductFilter, ProductFilters } from './ProductFilters'

export const CONTAINER = 'mx-auto w-full max-w-6xl px-4 sm:px-6'
/** The shop's main button, in its own colour; add padding and text size where used. */
export const STORE_BUTTON =
  'inline-flex items-center justify-center gap-1.5 rounded-[var(--sf-button-radius)] bg-[var(--sf-accent)] font-semibold text-[color:var(--sf-on-accent)] transition hover:opacity-90 disabled:opacity-50'
export const CARD = 'rounded-[var(--sf-radius)] border border-[color:var(--sf-border)] bg-[var(--sf-surface)]'
const MUTED = 'text-[color:var(--sf-muted)]'
/** Raised off the ruled frame around it. */
const RAISED = 'rounded-[var(--sf-radius)] bg-[var(--sf-surface)] shadow-[0_1px_2px_rgba(0,0,0,0.06),0_14px_24px_-14px_rgba(0,0,0,0.18)]'
const FRAME = 'border-l border-t border-[color:var(--sf-border)]'
const FRAME_CELL = 'border-b border-r border-[color:var(--sf-border)] p-1.5'
const HEADING = 'break-words text-xl font-bold sm:text-2xl'

const whatsAppUrl = (store: PublicStore) => (store.whatsapp_number ? `https://wa.me/${store.whatsapp_number}` : '')

export function StoreHeader({
  store,
  loading = false,
  homeHref,
  announcement,
  count,
  onCart,
}: {
  store: PublicStore | null
  loading?: boolean
  homeHref: string
  announcement: string
  count: number
  onCart: () => void
}) {
  const editing = useEditing()
  return (
    <>
      {(editing || announcement.trim()) && (
        <p
          className="break-words bg-[var(--sf-accent)] px-4 py-2 text-center text-xs font-semibold text-[color:var(--sf-on-accent)]"
        >
          <EditText at={{ area: 'announcement' }} value={announcement} max={160} placeholder="Add an announcement" />
        </p>
      )}
      <header className="sticky top-0 z-20 border-b border-[color:var(--sf-border)] bg-[var(--sf-surface)]">
        <div className="flex h-14 w-full items-center justify-between gap-4 px-4 sm:px-6">
          <Link to={homeHref} className="flex min-w-0 items-center gap-2.5">
            {store ? (
              <>
                <StoreLogo key={store.logo_url} name={store.name} logoUrl={store.logo_url} />
                <span className="truncate text-base font-bold tracking-tight">{displayStoreName(store.name)}</span>
              </>
            ) : (
              !loading && <span className="truncate text-base font-bold tracking-tight">Shefly</span>
            )}
          </Link>
          <button
            type="button"
            onClick={onCart}
            aria-label={`Open cart, ${count} ${count === 1 ? 'item' : 'items'}`}
            className={`${STORE_BUTTON} tap shrink-0 px-3.5 py-2 text-xs`}
          >
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
              shopping_bag
            </span>
            Cart
            {count > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[var(--sf-on-accent)] px-1.5 text-[11px] font-bold text-[color:var(--sf-accent)]">
                {count}
              </span>
            )}
          </button>
        </div>
      </header>
    </>
  )
}

export function StoreFooter({ store, footer }: { store: PublicStore | null; footer: StoreDesign['footer'] }) {
  const links = footer.links.filter((link) => link.label && safeUrl(link.url))
  const whatsApp = store && footer.show_contact ? whatsAppUrl(store) : ''
  const editing = useEditing()
  const hasDetails = editing || footer.text.trim() || links.length > 0
  return (
    <footer className="border-t border-[color:var(--sf-border)] bg-[var(--sf-surface)]">
      {store && hasDetails && (
        <div className={`${CONTAINER} flex flex-col gap-6 py-8 text-sm sm:flex-row sm:justify-between`}>
          <div className="min-w-0 max-w-md">
            <p className="break-words font-bold">{displayStoreName(store.name)}</p>
            {(editing || footer.text.trim()) && (
              <p className={`mt-2 whitespace-pre-line break-words ${MUTED}`}>
                <EditText at={{ area: 'footer' }} value={footer.text} max={600} multiline placeholder="Add your address, opening hours or a short description" />
              </p>
            )}
          </div>
          {(links.length > 0 || whatsApp) && (
            <ul className="space-y-1">
              {links.map((link, index) => (
                <li key={index}>
                  <a href={link.url} target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline-offset-4 hover:underline">
                    {link.label}
                  </a>
                </li>
              ))}
              {whatsApp && (
                <li>
                  <a href={whatsApp} target="_blank" rel="noopener noreferrer" className="inline-block py-1 underline-offset-4 hover:underline">
                    WhatsApp
                  </a>
                </li>
              )}
            </ul>
          )}
        </div>
      )}
      {store?.branding !== false && <p className={`${CONTAINER} py-4 text-center text-xs ${MUTED}`}>Powered by Shefly</p>}
    </footer>
  )
}

interface SectionsProps {
  store: PublicStore
  products: PublicProduct[]
  updatingPrices?: boolean
  homeHref: string
  onAdd: (product: PublicProduct) => void
  onOpenProduct?: () => void
  /** Kept by the page, so it is still set when the shopper comes back from a product. */
  filter?: ProductFilter
  onFilter?: (filter: ProductFilter) => void
}

export const SECTION_LIST = 'flex flex-col gap-10 pb-10 sm:gap-14 sm:pb-14'

/** The shop's front page: the seller's sections, in their order. */
export function StoreSections({ design, ...props }: SectionsProps & { design: StoreDesign }) {
  const shown = design.sections.filter(
    (s) => !s.hidden && SECTION_INFO[s.type] && !isEmptySection(s, !!props.store.whatsapp_number),
  )
  return (
    <div className={SECTION_LIST}>
      {shown.map((section, index) => (
        <section key={section.id} id={section.type === 'products' ? 'products' : undefined} className={`scroll-mt-20 ${sectionTop(section, index)}`}>
          <SectionBody section={section} pageTitle={!shown.some((s) => s.type === 'hero')} {...props} />
        </section>
      ))}
    </div>
  )
}

/** A full-width hero touches the header; any other first section gets space above it. */
export const sectionTop = (section: Section, index: number) =>
  index === 0 && !isFullWidthHero(section) ? 'pt-6 sm:pt-8' : ''

export function SectionBody({ section, pageTitle, ...props }: SectionsProps & { section: Section; pageTitle: boolean }) {
  const { store, products } = props
  const editing = useEditing()
  const { id } = section
  const framed = section.layout === 'framed'
  const itemInfo = SECTION_INFO[section.type].items
  // While editing, half-filled entries show too, so they can be finished.
  const items = editing ? section.items : filledItems(section)
  const itemAt = (index: number, field: 'title' | 'text' | 'image') => ({ area: 'item' as const, id, index, field })

  const heading = (editing || section.heading.trim()) && (
    <h2 className={HEADING}>
      <EditText at={{ area: 'section', id, field: 'heading' }} value={section.heading} max={120} placeholder="Add a heading" />
    </h2>
  )
  const text = (className: string, placeholder = 'Write something here') =>
    (editing || section.text.trim()) && (
      <p className={`whitespace-pre-line break-words text-sm leading-relaxed ${MUTED} ${className}`}>
        <EditText at={{ area: 'section', id, field: 'text' }} value={section.text} max={2000} multiline placeholder={placeholder} />
      </p>
    )

  switch (section.type) {
    case 'hero':
      return <Hero section={section} pictures={products.flatMap((p) => p.images.slice(0, 1).map((image) => image.url))} />

    case 'products':
      return <Products section={section} pageTitle={pageTitle} {...props} />

    case 'text':
      return (
        <div className={CONTAINER}>
          <div className={`max-w-3xl ${section.layout === 'center' ? 'mx-auto text-center' : ''}`}>
            {heading}
            {text('mt-3 sm:text-base')}
          </div>
        </div>
      )

    case 'image_text':
      return (
        <div className={`${CONTAINER} grid items-center gap-6 ${editing || section.image ? 'sm:grid-cols-2 lg:gap-12' : ''}`}>
          <Picture section={section} className={`aspect-[4/3] ${section.layout === 'image-right' ? 'sm:order-last' : ''}`} />
          <div className="min-w-0">
            {heading}
            {text('mt-3 sm:text-base')}
            <SectionButton section={section} className="mt-5" />
          </div>
        </div>
      )

    case 'features':
      return (
        <div className={CONTAINER}>
          {heading}
          <ul className={`grid sm:grid-cols-2 lg:grid-cols-3 ${framed ? FRAME : 'gap-3 sm:gap-4'} ${heading ? 'mt-5' : ''}`}>
            {items.map((item, index) => (
              <li key={index} className={framed ? FRAME_CELL : 'flex'}>
                <div className={`${framed ? `${RAISED} h-full` : `${CARD} w-full`} relative p-5`}>
                <RemoveItem sectionId={id} index={index} name="highlight" />
                {framed && (
                  <span aria-hidden="true" className="mb-10 inline-block rounded-[3px] bg-[var(--sf-accent)] px-2 py-1.5 text-xs font-semibold leading-none tabular-nums text-[color:var(--sf-on-accent)]">
                    {String(index + 1).padStart(2, '0')}
                  </span>
                )}
                <p className="break-words text-sm font-bold">
                  <EditText at={itemAt(index, 'title')} value={item.title} max={160} placeholder="Title" />
                </p>
                <p className={`mt-1.5 whitespace-pre-line break-words text-sm ${MUTED}`}>
                  <EditText at={itemAt(index, 'text')} value={item.text} max={800} multiline placeholder="A sentence about it" />
                </p>
                </div>
              </li>
            ))}
          </ul>
          {itemInfo && items.length < itemInfo.max && <AddItem sectionId={id}>Add highlight</AddItem>}
        </div>
      )

    case 'gallery':
      return (
        <div className={CONTAINER}>
          {heading}
          <ul className={`grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 ${heading ? 'mt-5' : ''}`}>
            {items.map((item, index) => (
              <li key={index} className="relative">
                <RemoveItem sectionId={id} index={index} name="picture" />
                {item.image ? (
                  <SkeletonImage src={designImageUrl(item.image)} alt={item.title} lazy className="aspect-square w-full rounded-[var(--sf-radius)]" />
                ) : (
                  <span className={`${EMPTY_PICTURE} aspect-square`} />
                )}
                <EditImage at={itemAt(index, 'image')} value={item.image} className="mt-2" />
                {(editing || item.title) && (
                  <p className={`mt-1.5 break-words text-xs ${MUTED}`}>
                    <EditText at={itemAt(index, 'title')} value={item.title} max={160} placeholder="Caption (optional)" />
                  </p>
                )}
              </li>
            ))}
          </ul>
          {itemInfo && items.length < itemInfo.max && <AddItem sectionId={id}>Add another picture</AddItem>}
        </div>
      )

    case 'reviews':
      return (
        <div className={CONTAINER}>
          {heading}
          <ul className={`grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3 ${heading ? 'mt-5' : ''}`}>
            {items.map((item, index) => (
              <li key={index} className={`${CARD} relative p-5`}>
                <RemoveItem sectionId={id} index={index} name="review" />
                <blockquote className="whitespace-pre-line break-words text-sm leading-relaxed">
                  {!editing && '“'}
                  <EditText at={itemAt(index, 'text')} value={item.text} max={800} multiline placeholder="What a customer told you" />
                  {!editing && '”'}
                </blockquote>
                {(editing || item.title) && (
                  <p className={`mt-3 break-words text-xs font-semibold ${MUTED}`}>
                    <EditText at={itemAt(index, 'title')} value={item.title} max={160} placeholder="Customer name" />
                  </p>
                )}
              </li>
            ))}
          </ul>
          {itemInfo && items.length < itemInfo.max && <AddItem sectionId={id}>Add review</AddItem>}
        </div>
      )

    case 'faq':
      return (
        <div className={CONTAINER}>
          {heading}
          <div className={`${framed ? `border border-[color:var(--sf-border)] ${editing ? '' : 'divide-y divide-[color:var(--sf-border)]'}` : 'max-w-3xl space-y-3'} ${heading ? 'mt-5' : ''}`}>
            {items.map((item, index) =>
              editing ? (
                // Always open: a closed answer couldn't be edited.
                <div key={index} className={`${CARD} relative px-5 py-4 text-sm`}>
                  <RemoveItem sectionId={id} index={index} name="question" />
                  <p className="break-words font-semibold">
                    <EditText at={itemAt(index, 'title')} value={item.title} max={160} placeholder="Question" />
                  </p>
                  <p className={`mt-2 break-words leading-relaxed ${MUTED}`}>
                    <EditText at={itemAt(index, 'text')} value={item.text} max={800} multiline placeholder="Answer" />
                  </p>
                </div>
              ) : (
                <details
                  key={index}
                  className={framed ? 'group/faq p-1.5 [&[open]>*]:bg-[var(--sf-surface)] [&>*]:px-4 sm:[&>*]:px-5' : `${CARD} px-5 py-1`}
                >
                  <summary
                    className={`cursor-pointer break-words text-sm font-semibold ${
                      framed
                        ? 'flex list-none items-center justify-between gap-4 rounded-[var(--sf-radius)] py-3.5 group-open/faq:rounded-b-none sm:text-lg [&::-webkit-details-marker]:hidden'
                        : 'py-3'
                    }`}
                  >
                    {framed ? <span className="min-w-0">{item.title}</span> : item.title}
                    {framed && (
                      <span aria-hidden="true" className="material-symbols-rounded shrink-0 text-[20px] transition group-open/faq:rotate-45">
                        add
                      </span>
                    )}
                  </summary>
                  <p className={`whitespace-pre-line break-words pb-4 text-sm leading-relaxed ${MUTED} ${framed ? 'rounded-b-[var(--sf-radius)]' : ''}`}>{item.text}</p>
                </details>
              ),
            )}
          </div>
          {itemInfo && items.length < itemInfo.max && <AddItem sectionId={id}>Add question</AddItem>}
        </div>
      )

    case 'contact':
      return (
        <div className={CONTAINER}>
          <div className={section.layout === 'grid' ? 'sf-panel rounded-[var(--sf-radius)] border border-[color:var(--sf-border)] px-6 py-14 text-center sm:py-20 [&_p]:text-[color:var(--sf-text)]' : `${CARD} p-6 text-center sm:p-10`}>
            {heading}
            {text('mx-auto mt-3 max-w-xl', 'Add your address or opening hours')}
            {whatsAppUrl(store) && (
              <a
                href={whatsAppUrl(store)}
                target="_blank"
                rel="noopener noreferrer"
                draggable={!editing}
                className={`${STORE_BUTTON} tap mt-5 max-w-full break-words px-5 py-2.5 text-sm`}
              >
                <EditText
                  at={{ area: 'section', id, field: 'button_label' }}
                  value={section.button_label || (editing ? '' : 'Chat on WhatsApp')}
                  max={40}
                  placeholder="Chat on WhatsApp"
                />
              </a>
            )}
          </div>
        </div>
      )

    default:
      return null
  }
}

const EMPTY_PICTURE =
  'block w-full rounded-[var(--sf-radius)] border-2 border-dashed border-[color:var(--sf-muted)] opacity-50'

/** A section's picture. While editing, there is always a place to add one. */
function Picture({ section, className, fallback }: { section: Section; className: string; fallback?: string }) {
  const editing = useEditing()
  const src = section.image ? designImageUrl(section.image) : fallback
  if (!src && !editing) return null
  return (
    <div className={`relative ${className}`}>
      {src ? <SkeletonImage src={src} className="h-full w-full rounded-[var(--sf-radius)]" /> : <span className={`${EMPTY_PICTURE} h-full`} />}
      <EditImage at={{ area: 'section', id: section.id, field: 'image' }} value={section.image} className="absolute inset-x-3 bottom-3" />
    </div>
  )
}

/** Goes to the seller's link, or down to the products when there isn't one. */
function SectionButton({ section, className = '', inverted = false }: { section: Section; className?: string; inverted?: boolean }) {
  const editing = useEditing()
  if (!editing && !section.button_label.trim()) return null
  const url = safeUrl(section.button_url)
  return (
    <a
      href={url || '#products'}
      {...(url ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      draggable={!editing}
      className={`${STORE_BUTTON} tap max-w-full break-words px-6 py-3 text-sm ${section.button_label.trim() ? '' : 'opacity-50'} ${className}`}
      style={inverted ? { backgroundColor: 'var(--sf-on-accent)', color: 'var(--sf-accent)' } : undefined}
    >
      <EditText at={{ area: 'section', id: section.id, field: 'button_label' }} value={section.button_label} max={40} placeholder="Add a button" />
    </a>
  )
}

/** `pictures`: one of each product, for shops that haven't added a picture of their own. */
function Hero({ section, pictures }: { section: Section; pictures: string[] }) {
  const editing = useEditing()
  const fallbackImage: string | undefined = pictures[0]
  const { id } = section
  const title = (editing || section.heading.trim()) && (
    <h1 className="break-words text-3xl font-bold leading-tight tracking-tight sm:text-5xl">
      <EditText at={{ area: 'section', id, field: 'heading' }} value={section.heading} max={120} placeholder="Add a heading" />
    </h1>
  )
  const body = (className = '') =>
    (editing || section.text.trim()) && (
      <p className={`mt-4 whitespace-pre-line break-words text-sm leading-relaxed sm:text-lg ${className}`}>
        <EditText at={{ area: 'section', id, field: 'text' }} value={section.text} max={2000} multiline placeholder="Add a short welcome" />
      </p>
    )

  if (section.layout === 'cover') {
    const image = section.image && designImageUrl(section.image)
    return (
      <div
        className={`relative flex min-h-[360px] items-center overflow-hidden sm:min-h-[480px] ${
          image ? 'bg-[#16181d] text-white' : 'bg-[var(--sf-accent)] text-[color:var(--sf-on-accent)]'
        }`}
      >
        {image && (
          <>
            <img src={image} alt="" className="absolute inset-0 h-full w-full object-cover" />
            <div className="absolute inset-0 bg-black/50" />
          </>
        )}
        <div className={`${CONTAINER} relative py-14`}>
          <div className="max-w-2xl">
            {title}
            {body()}
            <SectionButton section={section} inverted={!image} className="mt-7" />
          </div>
          <EditImage at={{ area: 'section', id, field: 'image' }} value={section.image} className="mt-6" />
        </div>
      </div>
    )
  }

  if (section.layout === 'grid') {
    // Fewer than three would look like something is missing.
    const row = pictures.length >= 3 ? pictures.slice(0, 4) : []
    const showImage = !!section.image
    return (
      <div className={`sf-panel overflow-hidden border-b border-[color:var(--sf-border)] pt-14 text-center sm:pt-24 ${showImage || row.length ? '' : 'pb-14 sm:pb-24'}`}>
        <div className={CONTAINER}>
          <div className="mx-auto max-w-3xl [&_h1]:text-balance [&_h1]:text-[38px] [&_h1]:leading-[1.08] [&_h1]:tracking-[-0.03em] sm:[&_h1]:text-6xl">
            {title}
            {body()}
            <SectionButton section={section} className="mt-7" />
          </div>
          <EditImage at={{ area: 'section', id, field: 'image' }} value={section.image} className="mt-6 justify-center" />
          {showImage ? (
            <div className="mx-auto mt-10 max-w-4xl rounded-t-[var(--sf-radius)] bg-[color:var(--sf-line)] px-1.5 pt-1.5 sm:mt-14">
              <SkeletonImage src={designImageUrl(section.image)} className="aspect-[16/9] w-full rounded-t-[var(--sf-radius)]" />
            </div>
          ) : (
            row.length > 0 && (
              <div aria-hidden="true" className="mx-auto -mb-8 mt-10 flex max-w-4xl justify-center gap-3 sm:mt-14 sm:gap-4">
                {row.map((src, index) => (
                  <div
                    key={src}
                    className={`min-w-0 flex-1 rounded-t-[var(--sf-radius)] bg-[color:var(--sf-line)] px-1.5 pt-1.5 ${index % 2 ? 'mt-8' : ''} ${index === 3 ? 'hidden sm:block' : ''}`}
                  >
                    <SkeletonImage src={src} className="aspect-[4/5] w-full rounded-t-[var(--sf-radius)]" />
                  </div>
                ))}
              </div>
            )
          )}
        </div>
      </div>
    )
  }

  if (section.layout === 'tall') {
    const hasPicture = editing || section.image || fallbackImage
    return (
      <div className={`${CONTAINER} grid items-center gap-8 ${hasPicture ? 'sm:grid-cols-[5fr_6fr] lg:gap-16' : 'py-10 text-center sm:py-20'}`}>
        <div className="min-w-0 [&_h1]:text-balance [&_h1]:text-[40px] [&_h1]:font-semibold [&_h1]:leading-[1.05] lg:[&_h1]:text-7xl">
          {title}
          {body(MUTED)}
          <SectionButton section={section} className="mt-8" />
        </div>
        <Picture section={section} fallback={fallbackImage} className={`aspect-[4/5] max-h-[640px] w-full ${hasPicture ? 'max-sm:order-first' : ''}`} />
      </div>
    )
  }

  if (section.layout === 'split') {
    return (
      <div className={`${CONTAINER} grid items-center gap-8 ${editing || section.image || fallbackImage ? 'sm:grid-cols-2 lg:gap-14' : ''}`}>
        <div className="min-w-0">
          {title}
          {body(MUTED)}
          <SectionButton section={section} className="mt-7" />
        </div>
        <Picture section={section} fallback={fallbackImage} className="aspect-[4/3]" />
      </div>
    )
  }

  return (
    <div className={`${CONTAINER} text-center`}>
      <div className="mx-auto max-w-3xl py-4 sm:py-8">
        {title}
        {body(MUTED)}
        <SectionButton section={section} className="mt-7" />
      </div>
      <Picture section={section} className="mt-4 aspect-[16/9]" />
    </div>
  )
}

function Products({
  section,
  pageTitle,
  store,
  products,
  updatingPrices,
  homeHref,
  onAdd,
  onOpenProduct,
  filter = NO_FILTER,
  onFilter = () => {},
}: SectionsProps & { section: Section; pageTitle: boolean }) {
  const editing = useEditing()
  const Title = pageTitle ? 'h1' : 'h2'
  // Services get a part of their own under the products, or the whole section if they are all the shop sells.
  const onlyServices = products.length > 0 && products.every((p) => p.type === 'service')
  const shown = canFilter(products) ? filterProducts(products, filter) : products
  const services = shown.filter((p) => p.type === 'service')
  const goods = shown.filter((p) => p.type !== 'service')
  const grid = { layout: section.layout, store, homeHref, onAdd, onOpenProduct }
  const intro =
    section.text.trim() ||
    store.description ||
    (store.currency === 'USDC'
      ? 'Browse our latest products and pay with USDC.'
      : 'moneymoves_mode' in store && store.moneymoves_mode
        ? 'Browse our latest products and pay online.'
        : 'Browse our latest products and place your order on WhatsApp.')

  const filters = canFilter(products) && (
    <ProductFilters products={products} filter={filter} shown={shown.length} onChange={onFilter} />
  )
  const noMatch = isFiltering(filter) && shown.length === 0 && (
    <div className="mt-6">
      <Notice icon="search_off" title="Nothing matches">
        Try another word, or clear the filters to see everything.
      </Notice>
    </div>
  )
  const servicesIntro = (
    <p className={`mt-1 max-w-2xl text-xs leading-relaxed sm:text-sm ${MUTED}`}>Order a service, then agree a time with us.</p>
  )
  if (onlyServices) {
    return (
      <div className={CONTAINER}>
        <Title id="services" className={pageTitle ? 'text-xl font-bold' : HEADING}>Services</Title>
        {servicesIntro}
        {filters}
        {noMatch || <ProductGrid products={services} {...grid} />}
      </div>
    )
  }

  return (
    <div className={CONTAINER}>
      <Title className={pageTitle ? 'text-xl font-bold' : HEADING}>
        <EditText
          at={{ area: 'section', id: section.id, field: 'heading' }}
          value={section.heading.trim() || editing ? section.heading : 'Products'}
          max={120}
          placeholder="Products"
        />
      </Title>
      <p className={`mt-1 max-w-2xl whitespace-pre-line break-words text-xs leading-relaxed sm:text-sm ${MUTED}`}>
        <EditText
          at={{ area: 'section', id: section.id, field: 'text' }}
          value={editing ? section.text : intro}
          max={2000}
          multiline
          placeholder={intro}
        />
      </p>
      {filters}
      {noMatch}
      {products.length === 0 ? (
        <div className="mt-6">
          {updatingPrices ? (
            <Notice icon="sell" title="Prices are being updated">
              This shop&apos;s products will be back shortly. Please check again soon.
            </Notice>
          ) : (
            <Notice icon="sell" title="No products yet">
              New products will show here. Please check back soon.
            </Notice>
          )}
        </div>
      ) : (
        goods.length > 0 && <ProductGrid products={goods} {...grid} />
      )}
      {services.length > 0 && (
        <>
          <h2
            id="services"
            className={`scroll-mt-20 ${goods.length > 0 ? 'mt-10 sm:mt-14' : 'mt-6'} ${pageTitle ? 'text-xl font-bold' : HEADING}`}
          >
            Services
          </h2>
          {servicesIntro}
          <ProductGrid products={services} {...grid} />
        </>
      )}
    </div>
  )
}

const COLUMNS: Record<string, string> = {
  large: 'gap-3 sm:gap-4 grid-cols-1 min-[420px]:grid-cols-2 lg:grid-cols-3',
  framed: `${FRAME} grid-cols-2 lg:grid-cols-4 sm:grid-cols-3`,
  clean: 'gap-x-4 gap-y-8 sm:gap-x-6 sm:gap-y-12 grid-cols-2 lg:grid-cols-3',
}
const PICTURE_SHAPE: Record<string, string> = { large: 'aspect-square', framed: 'aspect-square', clean: 'aspect-[4/5]' }

function ProductGrid({
  products,
  layout,
  store,
  homeHref,
  onAdd,
  onOpenProduct,
}: Pick<SectionsProps, 'products' | 'store' | 'homeHref' | 'onAdd' | 'onOpenProduct'> & { layout: string }) {
  const framed = layout === 'framed'
  const clean = layout === 'clean'
  const card = framed ? `${RAISED} h-full` : clean ? '' : `${CARD} transition hover:shadow-md`
  return (
    <ul className={`mt-6 grid auto-rows-fr ${COLUMNS[layout] ?? 'gap-3 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4'}`}>
      {products.map((product) => (
        <li key={product.id} className={framed ? FRAME_CELL : 'flex'}>
          <div className={`${card} group/card relative flex w-full flex-col overflow-hidden`}>
          <div
            className={`relative flex items-center justify-center overflow-hidden ${
              framed
                ? 'm-1.5 rounded-[calc(var(--sf-radius)*0.7)] bg-[var(--sf-bg)]'
                : clean
                  ? 'rounded-[var(--sf-radius)] bg-[var(--sf-border)]'
                  : 'border-b border-[color:var(--sf-border)] bg-gray-100'
            } ${PICTURE_SHAPE[layout] ?? 'aspect-[4/3]'}`}
          >
            {product.images[0] ? (
              <SkeletonImage
                src={product.images[0].url}
                lazy
                className={`!absolute inset-0 ${product.in_stock ? '' : 'opacity-60'}`}
              />
            ) : (
              <span className={`material-symbols-rounded text-[32px] ${framed || clean ? `${MUTED} opacity-50` : 'text-gray-300'}`} aria-hidden="true">
                image
              </span>
            )}
            {!product.in_stock && (
              <span className="absolute left-2 top-2 rounded-full bg-[#16181d] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Sold out
              </span>
            )}
          </div>
          <div className={`flex flex-1 flex-col ${clean ? 'pt-3.5' : 'p-3'}`}>
            <h3 title={product.name} className="line-clamp-1 break-all text-sm font-semibold leading-snug">
              {/* The link covers the whole card; the cart button sits above it. */}
              <Link
                to={`${homeHref === '/' ? '' : homeHref}/p/${product.slug}`}
                onClick={onOpenProduct}
                className="after:absolute after:inset-0 after:rounded-[var(--sf-radius)] focus:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-[color:var(--sf-text)]"
              >
                {product.name}
              </Link>
            </h3>
            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-2">
              <p className="text-sm font-bold">{formatMoney(product.price_kobo, store.currency)}</p>
              <button
                type="button"
                disabled={!product.in_stock}
                onClick={() => onAdd(product)}
                aria-label={product.in_stock ? `Add ${product.name} to cart` : `${product.name} is sold out`}
                className="tap relative z-10 w-full rounded-[var(--sf-button-radius)] border border-[color:var(--sf-muted)] px-3 py-1.5 text-xs font-semibold transition hover:bg-[var(--sf-bg)] disabled:opacity-60 sm:w-auto"
              >
                {product.in_stock ? 'Add to cart' : 'Sold out'}
              </button>
            </div>
          </div>
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Stands in for the products while the shop loads. */
export function ProductsSkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading products…</span>
      <div aria-hidden="true">
        <div className={`h-6 w-32 rounded ${SKELETON}`} />
        <div className={`mt-3 h-4 w-64 max-w-full rounded ${SKELETON}`} />
        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
          {Array.from({ length: 8 }, (_, n) => (
            <div key={n} className={`${CARD} overflow-hidden`}>
              <div className={`aspect-[4/3] ${SKELETON}`} />
              <div className="space-y-3 p-3">
                <div className={`h-4 w-3/4 rounded ${SKELETON}`} />
                <div className={`h-4 w-1/2 rounded ${SKELETON}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function Notice({ icon, title, role, children }: { icon: string; title: string; role?: 'alert'; children: ReactNode }) {
  return (
    <div role={role} className={`${CARD} p-12 text-center`}>
      <span className={`material-symbols-rounded text-[40px] ${MUTED}`} aria-hidden="true">
        {icon}
      </span>
      <h2 className="mt-3 text-base font-bold">{title}</h2>
      <p className={`mt-1 text-xs ${MUTED}`}>{children}</p>
    </div>
  )
}
