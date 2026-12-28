import { ReactNode } from 'react'
import { DASHBOARD_BUTTON } from './ui'

/** A message in place of a dashboard page's content, with one thing to do about it. */
export function PageNotice({ title, children, action, onAction }: { title: string; children: ReactNode; action: string; onAction: () => void }) {
  return (
    <div className="rounded-[10px] border border-[#e9e9e9] bg-white px-4 py-12 text-center">
      <h2 className="text-lg font-semibold tracking-[-0.02em] text-neutral-900">{title}</h2>
      <p className="mt-1 text-xs text-[#626262]">{children}</p>
      <button type="button" onClick={onAction} className={`${DASHBOARD_BUTTON} tap mt-5 px-4 py-2 text-xs`}>
        {action}
      </button>
    </div>
  )
}
