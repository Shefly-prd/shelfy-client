import * as Dialog from '@radix-ui/react-dialog'
import { KeyboardEvent, ReactNode, useEffect, useMemo, useState } from 'react'
import type { OrderItem, ProductItem } from '../lib/api'
import { formatMoney } from '../lib/money'
import { matches, matchesOrder, matchesProduct } from '../lib/search'
import { ignoreToasts } from '../lib/toast'

export interface SearchPage {
  label: string
  icon: string
  /** Other words sellers might look for it by. */
  keywords: string
  open: () => void
}

type ListName = 'products' | 'services' | 'orders'

interface Result {
  id: string
  title: string
  detail?: string
  icon: string
  image?: string
  open: () => void
}

/** Results of each kind before "Show all". */
const SHOWN = 5

const optionId = (index: number) => `dashboard-search-${index}`

/** Finds products, services, orders and pages from anywhere in the dashboard. */
export function DashboardSearch({
  open,
  onOpenChange,
  products,
  orders,
  pages,
  onProduct,
  onOrder,
  onShowAll,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  products: ProductItem[]
  orders: OrderItem[]
  pages: SearchPage[]
  onProduct: (product: ProductItem) => void
  onOrder: (order: OrderItem) => void
  onShowAll: (list: ListName, query: string) => void
}) {
  const [query, setQuery] = useState('')
  const [active, setActive] = useState(0)
  const q = query.trim()

  useEffect(() => {
    if (open) {
      setQuery('')
      setActive(0)
    }
  }, [open])

  const groups = useMemo(() => {
    const foundPages: Result[] = pages
      .filter((page) => !q || matches(q, [page.label, page.keywords]))
      .map((page) => ({ id: `page-${page.label}`, title: page.label, icon: page.icon, open: page.open }))
    if (!q) return [{ label: 'Go to', results: foundPages }]

    const list = (name: ListName, label: string, all: Result[]) => ({
      label,
      results:
        all.length > SHOWN
          ? [
              ...all.slice(0, SHOWN),
              { id: `all-${name}`, title: `Show all ${all.length} in ${label}`, icon: 'arrow_forward', open: () => onShowAll(name, q) },
            ]
          : all,
    })
    const found = products.filter((p) => matchesProduct(q, p))
    // A name is what sellers usually type, so those come before matches in a description.
    found.sort((a, b) => Number(matches(q, [b.name])) - Number(matches(q, [a.name])))
    const productResults = (services: boolean): Result[] =>
      found
        .filter((p) => (p.type === 'service') === services)
        .map((p) => ({
          id: p.id,
          title: p.name,
          detail: `${formatMoney(p.price_kobo, p.currency)}${p.is_active ? '' : ' · Draft'}${p.in_stock ? '' : ' · Sold out'}`,
          icon: services ? 'design_services' : 'sell',
          image: p.images[0]?.url,
          open: () => onProduct(p),
        }))
    const orderResults = orders
      .filter((o) => matchesOrder(q, o))
      .map((o) => ({
        id: o.id,
        title: `#${o.reference} · ${o.customer_name}`,
        detail: `${formatMoney(o.total_kobo, o.currency)} · ${o.status[0].toUpperCase()}${o.status.slice(1)}${o.archived_at ? ' · Archived' : ''}`,
        icon: 'shopping_bag',
        open: () => onOrder(o),
      }))
    return [
      list('products', 'Products', productResults(false)),
      list('services', 'Services', productResults(true)),
      list('orders', 'Orders', orderResults),
      { label: 'Pages', results: foundPages },
    ].filter((group) => group.results.length > 0)
  }, [q, products, orders, pages, onProduct, onOrder, onShowAll])

  const results = groups.flatMap((group) => group.results)
  // Results can shrink by themselves when the lists refresh.
  const current = Math.min(active, results.length - 1)

  const choose = (result: Result | undefined) => {
    if (!result) return
    onOpenChange(false)
    result.open()
  }

  const onKeyDown = (event: KeyboardEvent) => {
    // Enter can also be finishing a word in some keyboards.
    if (event.nativeEvent.isComposing || results.length === 0) return
    if (event.key === 'Enter') choose(results[current])
    else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      const next = (current + (event.key === 'ArrowDown' ? 1 : -1) + results.length) % results.length
      setActive(next)
      document.getElementById(optionId(next))?.scrollIntoView({ block: 'nearest' })
    } else return
    event.preventDefault()
  }

  let index = -1
  const renderResult = (result: Result): ReactNode => {
    index += 1
    const at = index
    return (
      <li
        key={result.id}
        id={optionId(at)}
        role="option"
        aria-selected={at === current}
        onMouseMove={() => at !== current && setActive(at)}
        onClick={() => choose(result)}
        className={`tap flex cursor-pointer items-center gap-3 rounded-[6px] px-2.5 py-2 ${at === current ? 'bg-[#f1f1f1]' : ''}`}
      >
        <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-[4px] border border-[#e9e9e9] bg-white text-[#626262]">
          {result.image ? (
            <img src={result.image} alt="" className="h-full w-full object-cover" />
          ) : (
            <span className="material-symbols-rounded text-[17px]" aria-hidden="true">
              {result.icon}
            </span>
          )}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{result.title}</span>
          {result.detail && <span className="block truncate text-xs text-[#626262]">{result.detail}</span>}
        </span>
      </li>
    )
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={ignoreToasts}
          className="fixed left-1/2 top-4 z-50 flex max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-col overflow-hidden rounded-[10px] bg-white text-[#181818] shadow-2xl focus:outline-none sm:top-[12vh] sm:max-h-[70vh]"
        >
          <Dialog.Title className="sr-only">Search your shop</Dialog.Title>
          <div className="flex shrink-0 items-center gap-2.5 border-b border-[#e9e9e9] pl-4 pr-2">
            <span className="material-symbols-rounded text-[20px] text-[#626262]" aria-hidden="true">
              search
            </span>
            <input
              type="text"
              role="combobox"
              aria-expanded="true"
              aria-controls="dashboard-search-results"
              aria-activedescendant={current >= 0 ? optionId(current) : undefined}
              aria-label="Search products, orders and pages"
              placeholder="Search products, orders and pages"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value)
                setActive(0)
              }}
              onKeyDown={onKeyDown}
              className="min-w-0 flex-1 bg-transparent py-4 text-base placeholder:text-[#626262] focus:outline-none sm:text-sm"
            />
            <Dialog.Close
              aria-label="Close search"
              className="tap inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[#626262] hover:bg-[#f1f1f1] hover:text-[#181818]"
            >
              <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                close
              </span>
            </Dialog.Close>
          </div>
          <div id="dashboard-search-results" role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto p-2">
            {groups.map((group) => (
              <ul key={group.label} role="group" aria-label={group.label} className="pb-1">
                <li role="presentation" className="px-2.5 pb-1 pt-2 text-xs font-medium text-[#626262]">
                  {group.label}
                </li>
                {group.results.map(renderResult)}
              </ul>
            ))}
          </div>
          <p role="status" className={results.length === 0 ? 'break-words px-4 pb-10 pt-6 text-center text-sm text-[#626262]' : 'sr-only'}>
            {results.length === 0
              ? `Nothing found for “${q}”. Try a product name, an order number or a customer's name.`
              : q && `${results.length} ${results.length === 1 ? 'result' : 'results'}`}
          </p>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
