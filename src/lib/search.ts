import type { OrderItem, ProductItem } from './api'

const plain = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()

/** True when every word of `query` is somewhere in the fields, whatever the order, capitals or accents. */
export function matches(query: string, fields: (string | null | undefined)[]) {
  const text = plain(fields.filter(Boolean).join(' '))
  return plain(query)
    .split(/\s+/)
    .every((word) => text.includes(word))
}

export const matchesProduct = (query: string, p: ProductItem) =>
  matches(query, [p.name, p.description, p.type, p.is_active ? 'active' : 'draft', p.in_stock ? '' : 'sold out'])

export function matchesOrder(query: string, o: OrderItem) {
  if (matches(query, [`#${o.reference}`, o.customer_name, o.customer_email, o.status, o.archived_at ? 'archived' : ''])) return true
  // Numbers are saved as 2348012345678, but sellers type 0801 234 5678 or +234 801...
  const digits = /^[\d\s+()-]+$/.test(query) ? query.replace(/\D/g, '').replace(/^0+/, '') : ''
  return digits.length >= 3 && !!o.customer_phone?.replace(/\D/g, '').includes(digits)
}
