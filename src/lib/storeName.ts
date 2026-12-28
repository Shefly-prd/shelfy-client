/** The name as shoppers see it: every word starts with a capital; the rest stays as the seller typed it. */
export const displayStoreName = (name: string) =>
  name.trim().replace(/(^|\s)(\S)/gu, (_, space: string, first: string) => space + first.toUpperCase())

/** A shop address made from its name: "Kora Shop" becomes "kora-shop". */
export function slugifyStoreName(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
}
