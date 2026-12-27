import { useEffect, useState } from 'react'
import { getPlans, Plan, startPlanCheckout, StoreSummary } from '../lib/api'
import { toast } from '../lib/toast'

const DAY_MS = 86_400_000
const REMIND_DAYS = 5

/** "₦15,000": plan prices are whole naira, so no ".00". */
const formatPrice = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG')}`

/** The shop's trial or plan, and paying for it. Null until the shop has loaded (or the API has no plans yet). */
export function usePlan(store: StoreSummary | null) {
  const [plans, setPlans] = useState<Plan[]>([])
  const [opening, setOpening] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPlans()
      .then((res) => !cancelled && setPlans(res.plans))
      .catch(() => {
        // The time left still shows; the button appears once prices load.
      })
    // Pressing Back on the payment page can bring this page back as it was left.
    const reset = () => setOpening(false)
    window.addEventListener('pageshow', reset)
    return () => {
      cancelled = true
      window.removeEventListener('pageshow', reset)
    }
  }, [])

  const current = store?.plan
  if (!store || !current) return null

  const daysLeft = current.expires_at
    ? Math.max(0, Math.ceil((Date.parse(current.expires_at) - Date.now()) / DAY_MS))
    : null
  const ended = !current.active
  const plan = plans.find((p) => p.id === current.id) ?? plans[0]

  const pay = async () => {
    if (!plan) return
    setOpening(true)
    try {
      const { checkout_url } = await startPlanCheckout(store.id, plan.id)
      window.location.assign(checkout_url)
    } catch (err) {
      setOpening(false)
      toast.error(err instanceof Error ? err.message : "We couldn't start the payment. Please try again.")
    }
  }

  return {
    storeName: store.name,
    onTrial: current.id === 'trial',
    ended,
    /** Ended, or nearly. */
    urgent: ended || (daysLeft !== null && daysLeft <= REMIND_DAYS),
    daysLeft: daysLeft === null ? null : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`,
    endsOn: current.expires_at
      ? new Date(current.expires_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })
      : null,
    planName: plan?.name ?? 'Pro',
    /** Null until prices load: there's nothing to pay for yet. */
    price: plan
      ? `${formatPrice(plan.price_kobo)}${plan.days === 30 ? '/month' : plan.days ? ` for ${plan.days} days` : ''}`
      : null,
    opening,
    pay: () => void pay(),
  }
}

export type PlanState = NonNullable<ReturnType<typeof usePlan>>
