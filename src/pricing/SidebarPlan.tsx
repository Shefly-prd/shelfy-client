import type { PlanState } from './usePlan'

/** The plan at a glance in the sidebar: time left and a way to pay on the trial, a mark once paid. */
export function SidebarPlan({
  plan,
  confirming,
  collapsed,
  onOpen,
}: {
  plan: PlanState
  /** A payment is being confirmed, so don't offer to pay again. */
  confirming: boolean
  /** The narrow, icons-only sidebar on large screens. */
  collapsed: boolean
  /** Shows the full plan details. */
  onOpen: () => void
}) {
  const { onTrial, ended, urgent, daysLeft, endsOn, planName, options, opening, pay } = plan
  // One plan to pay for: go straight there. More: the seller picks on the settings page.
  const only = options.length === 1 ? options[0] : null
  const paid = !onTrial && !ended
  const title = ended ? (onTrial ? 'Trial ended' : `${planName} ended`) : onTrial ? `${planName} free trial` : `${planName} plan`
  const detail = confirming ? 'Confirming your payment…' : ended ? 'Your shop is closed to customers' : paid ? (endsOn ? `Until ${endsOn}` : null) : daysLeft
  const icon = ended ? 'error' : paid ? 'verified' : 'hourglass_top'
  const iconColor = ended ? 'text-red-600' : paid ? 'text-[#1665d8]' : urgent ? 'text-amber-600' : 'text-[#626262]'
  const label = detail ? `${title}: ${detail}` : title

  return (
    <>
      {collapsed && (
        <button
          type="button"
          onClick={onOpen}
          title={label}
          aria-label={label}
          className="hidden w-full items-center justify-center rounded-[4px] border border-[#e9e9e9] bg-white py-2 transition hover:bg-[#f1f1f1] lg:flex"
        >
          <span className={`material-symbols-rounded text-[18px] ${iconColor}`}>{icon}</span>
        </button>
      )}
      <div className={`space-y-2.5 rounded-[6px] border border-[#e9e9e9] bg-white p-2.5 ${collapsed ? 'lg:hidden' : ''}`}>
        <button type="button" onClick={onOpen} className="tap flex w-full items-center gap-2.5 text-left">
          <span className={`material-symbols-rounded shrink-0 text-[20px] ${iconColor}`}>{icon}</span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold">{title}</span>
            {detail && (
              <span className={`block text-[11px] ${urgent && !ended ? 'text-amber-800' : 'text-[#626262]'}`}>{detail}</span>
            )}
          </span>
        </button>
        {options.length > 0 && !confirming && (onTrial || urgent) && (
          <button
            type="button"
            onClick={() => (only ? pay(only.id) : onOpen())}
            disabled={!!opening}
            className="tap w-full rounded-[4px] bg-[#1665d8] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1254b5] disabled:opacity-50"
          >
            {opening ? 'Opening payment…' : only ? `${only.action} ${only.name}` : 'Choose a plan'}
            {!opening && (
              <span className="block text-[11px] font-medium text-white/80">{only ? only.price : `From ${options[0].price}`}</span>
            )}
          </button>
        )}
      </div>
    </>
  )
}
