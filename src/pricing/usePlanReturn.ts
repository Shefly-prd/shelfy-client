import { useEffect, useRef, useState } from 'react'
import { getPlanOrder } from '../lib/api'

const CHECK_EVERY_MS = 3000
const GIVE_UP_AFTER_MS = 90_000

export interface PlanReturn {
  storeId: string
  orderId: string
}

/** Set when Money Moves has just sent the seller back: /dashboard?store=…&plan_order=… */
export const readPlanReturn = (search: string): PlanReturn | null => {
  const params = new URLSearchParams(search)
  const storeId = params.get('store')
  const orderId = params.get('plan_order')
  return storeId && orderId ? { storeId, orderId } : null
}

/**
 * Coming back proves nothing, so this waits for the backend to say the order is paid
 * (Money Moves tells it separately, usually within seconds).
 */
export function usePlanReturn(planReturn: PlanReturn | null, onPaid: () => void) {
  const [status, setStatus] = useState<'none' | 'confirming' | 'unconfirmed'>(planReturn ? 'confirming' : 'none')
  const paid = useRef(onPaid)
  paid.current = onPaid

  useEffect(() => {
    if (!planReturn) return
    let cancelled = false
    let timer: ReturnType<typeof setTimeout>
    const giveUpAt = Date.now() + GIVE_UP_AFTER_MS

    const check = async () => {
      const order = await getPlanOrder(planReturn.storeId, planReturn.orderId).catch(() => null)
      if (cancelled) return
      if (order?.paid) {
        setStatus('none')
        paid.current()
      } else if (Date.now() >= giveUpAt) {
        setStatus('unconfirmed')
      } else {
        timer = setTimeout(() => void check(), CHECK_EVERY_MS)
      }
    }
    void check()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [planReturn])

  return status
}
