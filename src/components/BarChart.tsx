import { useState } from 'react'

export interface Bar {
  key: string
  /** Full name, for the tooltip and screen readers. */
  label: string
  /** Shown under the bar; leave out to skip it. */
  tick?: string
  value: number
}

/** Columns over time, one series. The value shows on hover, tap or keyboard focus. */
export function BarChart({ bars, label, format }: { bars: Bar[]; label: string; format: (value: number) => string }) {
  const [active, setActive] = useState<number | null>(null)
  const max = Math.max(...bars.map((b) => b.value), 0)
  const shown = active === null ? undefined : bars[active]
  const position = active === null ? 0 : ((active + 0.5) / bars.length) * 100

  return (
    <div>
      <div className="relative pt-12" onPointerLeave={() => setActive(null)}>
        {shown && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 z-10 whitespace-nowrap rounded-[4px] bg-[#181818] px-2.5 py-1 text-[11px] text-white"
            style={{ left: `${position}%`, transform: `translateX(-${position}%)` }}
          >
            <span className="font-semibold">{format(shown.value)}</span>
            <span className="block text-neutral-300">{shown.label}</span>
          </div>
        )}
        <div role="group" aria-label={label} className={`flex h-40 items-end border-b border-neutral-300 ${bars.length > 40 ? 'gap-px' : 'gap-0.5'}`}>
          {bars.map((bar, index) => (
            <div
              key={bar.key}
              role="img"
              tabIndex={0}
              aria-label={`${bar.label}: ${format(bar.value)}`}
              onPointerEnter={() => setActive(index)}
              onPointerDown={() => setActive(index)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              className="flex h-full min-w-0 flex-1 items-end justify-center focus:outline-none"
            >
              <span
                className={`block w-full max-w-9 rounded-t-[4px] ${active === index ? 'bg-[#0f4796]' : 'bg-[#1665d8]'}`}
                style={{ height: max > 0 && bar.value > 0 ? `max(2px, ${(bar.value / max) * 100}%)` : 0 }}
              />
            </div>
          ))}
        </div>
      </div>
      <div aria-hidden="true" className="mt-1.5 flex gap-px text-[11px] text-[#626262]">
        {bars.map((bar) => (
          <span key={bar.key} className="flex min-w-0 flex-1 justify-center">
            <span className="whitespace-nowrap">{bar.tick}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
