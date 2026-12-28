import { useEffect, useRef, useState } from 'react'
import { ApiResponseError, cancelMoneyMovesOrder, checkMoneyMovesPayment, openMoneyMovesPayment } from '../lib/api'
import { toast } from '../lib/toast'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { PRIMARY_BUTTON } from '../components/ui'

/** A naira order waiting to be paid. Kept in this browser, so it's still here after the trip to Money Moves. */
export interface MoneyMovesOrder {
  reference: string
  total: string
  /** Missing when the shopper came back in another browser: they can check the payment but not start one. */
  token?: string
  test: boolean
  whatsappUrl: string | null
  savedAt: number
}

const KEEP_FOR_MS = 24 * 60 * 60 * 1000
const CHECK_EVERY_MS = 8000 // the API allows 10 checks a minute
const GIVE_UP_AFTER_MS = 2 * 60_000
const storageKey = (subdomain: string | null) => `shefly-moneymoves:${subdomain ?? window.location.host}`

export const saveMoneyMovesOrder = (subdomain: string | null, order: MoneyMovesOrder | null) => {
  try {
    if (order) localStorage.setItem(storageKey(subdomain), JSON.stringify(order))
    else localStorage.removeItem(storageKey(subdomain))
  } catch {
    // Storage can be blocked. Coming back still works, from the address.
  }
}

/** The order in the address if Money Moves has just sent the shopper back (?paid_order=…), else the saved one. */
export const loadMoneyMovesOrder = (subdomain: string | null, returned: string | null): MoneyMovesOrder | null => {
  let saved: MoneyMovesOrder | null = null
  try {
    saved = JSON.parse(localStorage.getItem(storageKey(subdomain)) || 'null') as MoneyMovesOrder | null
  } catch {
    // As above.
  }
  if (saved && Date.now() - saved.savedAt > KEEP_FOR_MS) saved = null
  if (!returned || saved?.reference === returned) return saved
  return { reference: returned, total: '', test: false, whatsappUrl: null, savedAt: Date.now() }
}

/** Goes to the Money Moves page. True if the order turned out to be paid already. */
export const goToMoneyMoves = async (subdomain: string | null, reference: string, token: string) => {
  const { paid, checkout_url } = await openMoneyMovesPayment(subdomain, reference, token)
  if (checkout_url) window.location.assign(checkout_url)
  return paid
}

export function MoneyMovesPayment({
  subdomain,
  order,
  confirming,
  onPaid,
  onArrange,
  onDismiss,
}: {
  subdomain: string | null
  order: MoneyMovesOrder
  /** Just back from Money Moves: check by ourselves for a while. */
  confirming: boolean
  onPaid: () => void
  /** It can't be paid online after all: the shop arranges payment. */
  onArrange: () => void
  onDismiss: () => void
}) {
  const [watching, setWatching] = useState(confirming)
  const [busy, setBusy] = useState('')
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const paid = useRef(onPaid)
  paid.current = onPaid

  // Coming back proves nothing, so wait for our own API to see the payment.
  useEffect(() => {
    if (!watching) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const giveUpAt = Date.now() + GIVE_UP_AFTER_MS
    const check = async () => {
      const res = await checkMoneyMovesPayment(subdomain, order.reference).catch(() => null)
      if (cancelled) return
      if (res?.paid) paid.current()
      else if (Date.now() >= giveUpAt) setWatching(false)
      else timer = setTimeout(() => void check(), CHECK_EVERY_MS)
    }
    void check()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [watching, subdomain, order.reference])

  const run = async (label: string, action: () => Promise<boolean>, notPaid?: string) => {
    setBusy(label)
    try {
      if (await action()) onPaid()
      else if (notPaid) toast.error(notPaid)
    } catch (err) {
      if (err instanceof ApiResponseError && err.code === 'ARRANGE_WITH_SHOP') onArrange()
      if (err instanceof ApiResponseError && err.code === 'NOT_PAYABLE') onDismiss() // cancelled meanwhile
      toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy('')
    }
  }

  const cancelOrder = () => {
    setConfirmingCancel(false)
    void run('Cancelling…', async () => {
      const { paid } = await cancelMoneyMovesOrder(subdomain, order.reference, order.token!)
      if (!paid) {
        toast.success(`Order ${order.reference} is cancelled.`)
        onDismiss()
      }
      return paid
    })
  }

  return (
    <div className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">Order {order.reference}</p>
        <p className="shrink-0 font-bold">{order.total}</p>
      </div>
      <p className="mt-1 text-xs text-gray-600" role="status">
        {order.test && 'Test payment: no real money. '}
        {watching
          ? 'Confirming your payment. This can take a minute.'
          : 'Not confirmed as paid yet. If you have paid, it can take a few minutes, and the shop will be told.'}
      </p>
      {order.token && !watching && (
        <button
          type="button"
          disabled={!!busy}
          onClick={() => void run('Opening payment page…', () => goToMoneyMoves(subdomain, order.reference, order.token!))}
          className={`${PRIMARY_BUTTON} tap mt-3 w-full px-4 py-2.5 text-sm`}
        >
          {busy || `Pay ${order.total}`}
        </button>
      )}
      {!watching && !busy && (
        <>
          <button
            type="button"
            onClick={() =>
              void run(
                'Checking…',
                async () => (await checkMoneyMovesPayment(subdomain, order.reference)).paid,
                'We can’t see your payment yet. Please check again in a moment.',
              )
            }
            className="tap mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
          >
            I’ve paid, check again
          </button>
          {order.token && (
            <button
              type="button"
              onClick={() => setConfirmingCancel(true)}
              className="tap mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-red-700 hover:bg-red-50"
            >
              Cancel order
            </button>
          )}
          <button
            type="button"
            onClick={onDismiss}
            className="tap mt-1 w-full py-1.5 text-xs font-medium text-gray-600 underline underline-offset-2"
          >
            Close
          </button>
        </>
      )}
      <ConfirmDialog
        open={confirmingCancel}
        title="Cancel this order?"
        confirmLabel="Cancel order"
        cancelLabel="Keep it"
        danger
        onConfirm={cancelOrder}
        onCancel={() => setConfirmingCancel(false)}
      >
        If you have already sent the money, keep the order: it can take a few minutes to show.
      </ConfirmDialog>
    </div>
  )
}
