import { useEffect, useRef, useState } from 'react'
import { getOrders, markOrdersSeen, OrderItem } from './api'
import { formatMoney } from './money'
import { toast } from './toast'

const REFRESH_MS = 12_000

/** Newest first. Keeps our copy of an order when it is more recent than the one just fetched. */
const mergeOrders = (current: OrderItem[], fetched: OrderItem[]) => {
  const merged = new Map(current.map((o) => [o.id, o]))
  for (const order of fetched) {
    const ours = merged.get(order.id)
    if (!ours || order.updated_at >= ours.updated_at) merged.set(order.id, order)
  }
  return [...merged.values()].sort((a, b) => b.created_at.localeCompare(a.created_at))
}

const announce = (added: OrderItem[]) =>
  toast.success(
    added.length === 1
      ? `New order #${added[0].reference}: ${formatMoney(added[0].total_kobo, added[0].currency)}`
      : `${added.length} new orders`,
  )

/**
 * A shop's orders, kept up to date while the tab is visible. `newCount` is how many arrived since the seller last
 * had the orders list open; pass `viewing` while it is.
 */
export function useOrders(storeId: string | undefined, viewing: boolean) {
  const [orders, setOrders] = useState<OrderItem[]>([])
  const [seenAt, setSeenAt] = useState('')
  /** Null until the first load, so orders that were already there aren't announced. */
  const known = useRef<Set<string> | null>(null)

  useEffect(() => {
    setOrders([])
    setSeenAt('')
    known.current = null
    if (!storeId) return
    let cancelled = false
    let busy = false

    const refresh = async (everything: boolean) => {
      if (busy || cancelled) return
      busy = true
      const first = known.current === null
      try {
        const res = await getOrders(storeId, { newestOnly: !everything && !first })
        if (cancelled) return
        const added = first ? [] : res.orders.filter((o) => !known.current!.has(o.id))
        known.current = new Set([...(known.current ?? []), ...res.orders.map((o) => o.id)])
        setOrders((prev) => mergeOrders(prev, res.orders))
        setSeenAt((prev) => (res.seen_at && res.seen_at > prev ? res.seen_at : prev))
        if (added.length > 0) announce(added)
      } catch (err) {
        // Later refreshes try again by themselves.
        if (first && everything && !cancelled) toast.error(err instanceof Error ? err.message : 'Failed to load your orders.')
      } finally {
        busy = false
      }
    }
    void refresh(true)

    const timer = setInterval(() => {
      if (!document.hidden) void refresh(false)
    }, REFRESH_MS)
    const handleReturn = () => {
      if (!document.hidden) void refresh(true)
    }
    window.addEventListener('focus', handleReturn)
    document.addEventListener('visibilitychange', handleReturn)
    return () => {
      cancelled = true
      clearInterval(timer)
      window.removeEventListener('focus', handleReturn)
      document.removeEventListener('visibilitychange', handleReturn)
    }
  }, [storeId])

  const newest = orders[0]?.created_at
  useEffect(() => {
    if (!viewing || !storeId || !newest || newest <= seenAt) return
    setSeenAt(newest)
    markOrdersSeen(storeId, newest).catch(() => {
      // Only means the badge may come back next time.
    })
  }, [viewing, storeId, newest, seenAt])

  const newCount = viewing ? 0 : orders.filter((o) => o.archived_at === null && o.created_at > seenAt).length
  return { orders, setOrders, newCount }
}
