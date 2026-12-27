/** The name as shoppers see it: every word starts with a capital; the rest stays as the seller typed it. */
export const displayStoreName = (name: string) =>
  name.trim().replace(/(^|\s)(\S)/gu, (_, space: string, first: string) => space + first.toUpperCase())
