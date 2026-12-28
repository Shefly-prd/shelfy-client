import type { PlanState } from './usePlan'

/** The plan at a glance in the sidebar: time left and Upgrade on the trial, a Pro mark once paid. */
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
  const { onTrial, ended, urgent, daysLeft, endsOn, planName, price, opening, pay } = plan
  const paid = !onTrial && !ended
  const title = ended ? (onTrial ? 'Trial ended' : `${planName} ended`) : onTrial ? 'Free trial' : `${planName} plan`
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
        {price && !confirming && (onTrial || urgent) && (
          <button
            type="button"
            onClick={pay}
            disabled={opening}
            className="tap w-full rounded-[4px] bg-[#1665d8] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1254b5] disabled:opacity-50"
          >
            {opening ? 'Opening payment…' : `${onTrial ? 'Upgrade to' : 'Renew'} ${planName}`}
            {!opening && <span className="block text-[11px] font-medium text-white/80">{price}</span>}
          </button>
        )}
      </div>
    </>
  )
}
