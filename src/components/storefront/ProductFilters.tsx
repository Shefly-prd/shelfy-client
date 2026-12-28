import type { PublicProduct } from '../../lib/api'
import { matches } from '../../lib/search'
import { useEditing } from './edit'

export interface ProductFilter {
  query: string
  type: 'all' | 'product' | 'service'
  inStock: boolean
  sort: 'featured' | 'price-low' | 'price-high' | 'name'
}

export const NO_FILTER: ProductFilter = { query: '', type: 'all', inStock: false, sort: 'featured' }

/** A shop with only a few things to buy shows them all at a glance. */
const MIN_PRODUCTS = 4

export const canFilter = (products: PublicProduct[]) => products.length >= MIN_PRODUCTS

/** Sorting alone hides nothing, so it doesn't count. */
export const isFiltering = (f: ProductFilter) => !!f.query.trim() || f.type !== 'all' || f.inStock

const SORTS: Record<ProductFilter['sort'], { label: string; compare?: (a: PublicProduct, b: PublicProduct) => number }> = {
  featured: { label: 'Featured' },
  'price-low': { label: 'Price: low to high', compare: (a, b) => a.price_kobo - b.price_kobo },
  'price-high': { label: 'Price: high to low', compare: (a, b) => b.price_kobo - a.price_kobo },
  name: { label: 'Name: A to Z', compare: (a, b) => a.name.localeCompare(b.name) },
}

export function filterProducts(products: PublicProduct[], f: ProductFilter) {
  const found = products.filter(
    (p) =>
      (f.type === 'all' || (p.type === 'service') === (f.type === 'service')) &&
      (!f.inStock || p.in_stock) &&
      matches(f.query, [p.name, p.description]),
  )
  const { compare } = SORTS[f.sort]
  return compare ? found.sort(compare) : found
}

const CONTROL =
  'tap h-10 rounded-[var(--sf-button-radius)] border border-[color:var(--sf-border)] bg-[var(--sf-surface)] text-sm text-[color:var(--sf-text)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--sf-text)]'

/** Search, filters and sorting above a shop's products. Offers only the filters that would change something. */
export function ProductFilters({
  products,
  filter,
  shown,
  onChange,
}: {
  products: PublicProduct[]
  filter: ProductFilter
  /** How many products are left. */
  shown: number
  onChange: (filter: ProductFilter) => void
}) {
  // In the store editor this only shows where the filters will be.
  const editing = !!useEditing()
  const set = (change: Partial<ProductFilter>) => onChange({ ...filter, ...change })
  const bothTypes = products.some((p) => p.type === 'service') && products.some((p) => p.type !== 'service')
  const someSoldOut = products.some((p) => !p.in_stock) && products.some((p) => p.in_stock)
  const filtering = isFiltering(filter)

  const pill = (label: string, on: boolean, onClick: () => void) => (
    <button
      key={label}
      type="button"
      aria-pressed={on}
      disabled={editing}
      onClick={onClick}
      className={`tap h-9 rounded-[var(--sf-button-radius)] border px-3.5 text-xs font-semibold transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--sf-text)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--sf-bg)] ${
        on
          ? 'border-[color:var(--sf-accent)] bg-[var(--sf-accent)] text-[color:var(--sf-on-accent)]'
          : 'border-[color:var(--sf-border)] bg-[var(--sf-surface)]'
      }`}
    >
      {label}
    </button>
  )

  return (
    <div role="search" aria-label="Products" className={`mt-5 ${editing ? 'pointer-events-none' : ''}`}>
      <div className="flex flex-col gap-2 sm:flex-row">
        <div className="relative min-w-0 flex-1">
          <span
            className="material-symbols-rounded pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[20px] text-[color:var(--sf-muted)]"
            aria-hidden="true"
          >
            search
          </span>
          <input
            type="text"
            inputMode="search"
            enterKeyHint="search"
            autoComplete="off"
            aria-label="Search this shop"
            placeholder="Search this shop"
            maxLength={100}
            disabled={editing}
            value={filter.query}
            onChange={(e) => set({ query: e.target.value })}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            className={`${CONTROL} w-full pl-10 pr-10 placeholder:text-[color:var(--sf-muted)]`}
          />
          {filter.query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => set({ query: '' })}
              className="tap absolute inset-y-0 right-0 inline-flex w-10 items-center justify-center text-[color:var(--sf-muted)]"
            >
              <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
                close
              </span>
            </button>
          )}
        </div>
        <div className="relative sm:w-52">
          <select
            aria-label="Sort products"
            disabled={editing}
            value={filter.sort}
            onChange={(e) => set({ sort: e.target.value as ProductFilter['sort'] })}
            className={`${CONTROL} w-full appearance-none pl-3.5 pr-10`}
          >
            {Object.entries(SORTS).map(([value, { label }]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
          <span
            className="material-symbols-rounded pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[20px] text-[color:var(--sf-muted)]"
            aria-hidden="true"
          >
            expand_more
          </span>
        </div>
      </div>
      {(bothTypes || someSoldOut) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {bothTypes && (
            <>
              {pill('All', filter.type === 'all', () => set({ type: 'all' }))}
              {pill('Products', filter.type === 'product', () => set({ type: 'product' }))}
              {pill('Services', filter.type === 'service', () => set({ type: 'service' }))}
            </>
          )}
          {someSoldOut && pill('In stock only', filter.inStock, () => set({ inStock: !filter.inStock }))}
        </div>
      )}
      <div className="flex items-center gap-3 text-xs text-[color:var(--sf-muted)]">
        <p role="status" className={filtering ? 'mt-3' : ''}>
          {filtering && `Showing ${shown} of ${products.length}`}
        </p>
        {filtering && (
          <button
            type="button"
            onClick={() => onChange({ ...NO_FILTER, sort: filter.sort })}
            className="mt-3 font-semibold text-[color:var(--sf-text)] underline underline-offset-2"
          >
            Clear filters
          </button>
        )}
      </div>
    </div>
  )
}
