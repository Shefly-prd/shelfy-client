import type { PlanState } from './usePlan'

/** The shop's trial or plan in full, with the button to pay for the next stretch. */
export function PlanCard({
  plan,
  payment = 'none',
  onlyWhenNeeded = false,
}: {
  plan: PlanState
  /** A payment the seller has just come back from. */
  payment?: 'none' | 'confirming' | 'unconfirmed'
  /** Stay hidden until the time is nearly up. */
  onlyWhenNeeded?: boolean
}) {
  const { storeName, onTrial, ended, urgent, daysLeft, endsOn, planName, price, opening, pay } = plan
  if (onlyWhenNeeded && !urgent && payment === 'none') return null

  const title =
    payment === 'confirming'
      ? 'Confirming your payment…'
      : ended
        ? onTrial
          ? 'Your free trial has ended'
          : `Your ${planName} plan has ended`
        : `${onTrial ? 'Free trial' : `${planName} plan`}${daysLeft ? `: ${daysLeft}` : ''}`

  const detail =
    payment === 'confirming'
      ? 'This usually takes a few seconds.'
      : payment === 'unconfirmed'
        ? "We haven't received your payment yet. If you've paid, your plan updates by itself once the payment is confirmed, so don't pay again."
        : ended
          ? `${storeName} is closed to customers. Your products and orders are safe, and it opens again as soon as you pay.`
          : endsOn
            ? onTrial
              ? `Your trial ends on ${endsOn}. After that, ${storeName} needs ${planName} to stay open. ${planName} starts the day you pay, and unused trial days aren't added.`
              : `Paid until ${endsOn}. It doesn't renew by itself; paying early adds to your remaining days.`
            : null

  return (
    <section
      aria-label="Your plan"
      className={`flex flex-col gap-4 rounded-[10px] border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5 ${
        payment !== 'confirming' && ended
          ? 'border-red-200 bg-red-50'
          : payment !== 'confirming' && urgent
            ? 'border-amber-200 bg-amber-50'
            : 'border-[#e9e9e9] bg-white'
      }`}
    >
      <div className="min-w-0" aria-live="polite">
        <h2 className="text-base font-semibold tracking-[-0.02em] text-[#181818]">{title}</h2>
        {detail && <p className="mt-0.5 break-words text-xs text-neutral-600">{detail}</p>}
      </div>
      {price && payment !== 'confirming' && (
        <button
          type="button"
          onClick={pay}
          disabled={opening}
          className="tap shrink-0 self-start sm:self-auto rounded-[4px] bg-[#1665d8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1254b5] disabled:opacity-50"
        >
          {opening ? 'Opening payment…' : `${onTrial ? 'Upgrade to' : 'Renew'} ${planName} · ${price}`}
        </button>
      )}
    </section>
  )
}
