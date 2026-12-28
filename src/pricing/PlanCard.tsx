import type { PlanState } from './usePlan'

function Includes({ option }: { option: PlanState['options'][number] }) {
  return (
    <p className="mt-1 text-center text-[11px] text-neutral-600">
      {option.images} images per product, {option.customDomain ? 'your own domain' : 'no custom domain'}, {option.templates ?? 'all'} templates,{' '}
      {option.reports ? 'sales reports' : 'no reports'}
    </p>
  )
}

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
  const { storeName, onTrial, ended, urgent, daysLeft, endsOn, planName, options, laterOptions, opening, pay, tryOptions, switching, tryPlan } = plan
  if (onlyWhenNeeded && !urgent && payment === 'none') return null

  const title =
    payment === 'confirming'
      ? 'Confirming your payment…'
      : ended
        ? onTrial
          ? 'Your free trial has ended'
          : `Your ${planName} plan has ended`
        : `${onTrial ? `${planName} free trial` : `${planName} plan`}${daysLeft ? `: ${daysLeft}` : ''}`

  const detail =
    payment === 'confirming'
      ? 'This usually takes a few seconds.'
      : payment === 'unconfirmed'
        ? "We haven't received your payment yet. If you've paid, your plan updates by itself once the payment is confirmed, so don't pay again."
        : ended
          ? `${storeName} is closed to customers. Your products and orders are safe, and it opens again as soon as you pay.`
          : endsOn
            ? onTrial
              ? `You're trying the ${planName} plan until ${endsOn}. After that, ${storeName} needs a plan to stay open. A plan starts the day you pay, and unused trial days aren't added.`
              : `Paid until ${endsOn}. It doesn't renew by itself; renewing early adds to your remaining days.${
                  options.length > 1 ? ` Moving to another plan starts it the day you pay, and unused ${planName} days aren't added.` : ''
                }`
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
        {payment !== 'confirming' &&
          tryOptions.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => tryPlan(option.id)}
              disabled={switching}
              className="tap mt-2 inline-flex items-center text-xs font-semibold text-[#1665d8] hover:underline disabled:opacity-50"
            >
              {switching ? 'Switching…' : `Try ${option.name} free instead`}
            </button>
          ))}
      </div>
      {options.length > 0 && payment !== 'confirming' && (
        <ul className="flex shrink-0 flex-col gap-2 sm:w-64">
          {options.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                onClick={() => pay(option.id)}
                disabled={!!opening}
                className="tap w-full rounded-[4px] bg-[#1665d8] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#1254b5] disabled:opacity-50"
              >
                {opening === option.id ? 'Opening payment…' : `${option.action} ${option.name} · ${option.price}`}
              </button>
              {options.length + laterOptions.length > 1 && <Includes option={option} />}
            </li>
          ))}
          {laterOptions.map((option) => (
            <li key={option.id}>
              <button
                type="button"
                disabled
                className="tap w-full cursor-not-allowed rounded-[4px] border border-neutral-300 bg-neutral-100 px-4 py-2 text-xs font-semibold text-neutral-600"
              >
                {option.name} · {option.price}
              </button>
              <Includes option={option} />
              <p className="mt-0.5 text-center text-[11px] font-medium text-neutral-800">
                You can move to {option.name} when {planName} ends{endsOn ? ` on ${endsOn}` : ''}.
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
