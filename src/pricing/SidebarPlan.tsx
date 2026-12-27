import type { PlanState } from './usePlan'

/** The plan at a glance in the dark sidebar: time left and Upgrade on the trial, a Pro mark once paid. */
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
  const iconColor = ended ? 'text-red-400' : paid ? 'text-[#60a5fa]' : urgent ? 'text-amber-400' : 'text-zinc-400'
  const label = detail ? `${title}: ${detail}` : title

  return (
    <>
      {collapsed && (
        <button
          type="button"
          onClick={onOpen}
          title={label}
          aria-label={label}
          className="hidden w-full items-center justify-center rounded-lg bg-white/[0.05] py-2 transition hover:bg-white/[0.1] lg:flex"
        >
          <span className={`material-symbols-rounded text-[18px] ${iconColor}`}>{icon}</span>
        </button>
      )}
      <div className={`space-y-2.5 rounded-xl bg-white/[0.05] p-2.5 ${collapsed ? 'lg:hidden' : ''}`}>
        <button type="button" onClick={onOpen} className="tap flex w-full items-center gap-2.5 text-left">
          <span className={`material-symbols-rounded shrink-0 text-[20px] ${iconColor}`}>{icon}</span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-white">{title}</span>
            {detail && (
              <span className={`block text-[11px] ${urgent && !ended ? 'text-amber-300' : 'text-zinc-400'}`}>{detail}</span>
            )}
          </span>
        </button>
        {price && !confirming && (onTrial || urgent) && (
          <button
            type="button"
            onClick={pay}
            disabled={opening}
            className="tap w-full rounded-lg bg-[#2563eb] px-2.5 py-2 text-xs font-semibold text-white transition hover:bg-[#1d4ed8] disabled:opacity-50"
          >
            {opening ? 'Opening payment…' : `${onTrial ? 'Upgrade to' : 'Renew'} ${planName}`}
            {!opening && <span className="block text-[11px] font-medium text-white/80">{price}</span>}
          </button>
        )}
      </div>
    </>
  )
}
