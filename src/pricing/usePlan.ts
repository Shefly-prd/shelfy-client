import { useEffect, useState } from 'react'
import { getPlans, Plan, startPlanCheckout, StorePlan, StoreSummary, switchTrialPlan } from '../lib/api'
import { toast } from '../lib/toast'

const DAY_MS = 86_400_000
const REMIND_DAYS = 5

/** "₦15,000": plan prices are whole naira, so no ".00". */
const formatPrice = (kobo: number) => `₦${(kobo / 100).toLocaleString('en-NG')}`

const formatPlanPrice = (plan: Plan) =>
  `${formatPrice(plan.price_kobo)}${plan.days === 30 ? '/month' : plan.days ? ` for ${plan.days} days` : ''}`

/** For when prices haven't loaded. Keep in step with backend/src/pricing/plans.ts. */
const STARTER_TEMPLATES = ['classic', 'studio', 'boutique']

/** The shop's trial or plan, and paying for it. Null until the shop has loaded (or the API has no plans yet). */
export function usePlan(store: StoreSummary | null, onPlanChange: (storeId: string, plan: StorePlan) => void) {
  const [plans, setPlans] = useState<Plan[]>([])
  /** The id of the plan whose payment page is opening. */
  const [opening, setOpening] = useState('')
  const [switching, setSwitching] = useState(false)

  useEffect(() => {
    let cancelled = false
    getPlans()
      .then((res) => !cancelled && setPlans(res.plans))
      .catch(() => {
        // The time left still shows; the button appears once prices load.
      })
    // Pressing Back on the payment page can bring this page back as it was left.
    const reset = () => setOpening('')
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
  const onTrial = current.id === 'trial'
  // The plan whose limits apply: the paid one, or the one being tried.
  const planId = onTrial ? (current.trial_plan ?? 'pro') : current.id
  const plan = plans.find((p) => p.id === planId)
  // Before the plan ends: renew it or move up. After that, any plan.
  const canPay = (p: Plan) => ended || onTrial || !plan || p.price_kobo >= plan.price_kobo
  const all = [...plans]
    .sort((a, b) => a.price_kobo - b.price_kobo)
    .map((p) => ({
      id: p.id,
      name: p.name,
      canPay: canPay(p),
      price: formatPlanPrice(p),
      customDomain: p.custom_domain !== false,
      images: p.images_per_product ?? 5,
      templates: p.templates?.length ?? null,
      reports: p.reports ?? p.id !== 'starter',
      action: p.id === current.id ? 'Renew' : onTrial ? 'Pay for' : plan && p.price_kobo < plan.price_kobo ? 'Choose' : 'Upgrade to',
    }))

  const pay = async (planId: string) => {
    setOpening(planId)
    try {
      const { checkout_url } = await startPlanCheckout(store.id, planId)
      window.location.assign(checkout_url)
    } catch (err) {
      setOpening('')
      toast.error(err instanceof Error ? err.message : "We couldn't start the payment. Please try again.")
    }
  }

  const tryPlan = async (id: string) => {
    setSwitching(true)
    try {
      onPlanChange(store.id, (await switchTrialPlan(store.id, id)).plan)
      toast.success(`You're now trying ${plans.find((p) => p.id === id)?.name ?? 'the other plan'}.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "We couldn't switch your plan. Please try again.")
    } finally {
      setSwitching(false)
    }
  }

  return {
    storeName: store.name,
    onTrial,
    ended,
    /** Ended, or nearly. */
    urgent: ended || (daysLeft !== null && daysLeft <= REMIND_DAYS),
    daysLeft: daysLeft === null ? null : `${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`,
    endsOn: current.expires_at
      ? new Date(current.expires_at).toLocaleDateString('en-NG', { day: 'numeric', month: 'long', year: 'numeric' })
      : null,
    planName: plan?.name ?? (planId === 'starter' ? 'Starter' : 'Pro'),
    customDomain: plan ? plan.custom_domain !== false : planId !== 'starter',
    /** Null = all of them. */
    templates: plan?.templates !== undefined ? plan.templates : planId === 'starter' ? STARTER_TEMPLATES : null,
    reports: plan?.reports ?? planId !== 'starter',
    images: plan?.images_per_product ?? (planId === 'starter' ? 3 : 5),
    /** The plans to pay for now, cheapest first. Empty until prices load. */
    options: all.filter((p) => p.canPay),
    /** Cheaper plans, which can be paid for once this one ends. */
    laterOptions: all.filter((p) => !p.canPay),
    opening,
    /** The other plans to try during the free trial. */
    tryOptions: onTrial && !ended && current.trial_plan ? plans.filter((p) => p.id !== planId).map(({ id, name }) => ({ id, name })) : [],
    switching,
    tryPlan: (id: string) => void tryPlan(id),
    pay: (planId: string) => void pay(planId),
  }
}

export type PlanState = NonNullable<ReturnType<typeof usePlan>>
