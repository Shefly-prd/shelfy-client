import { ReactNode, useId, useState } from 'react'

/* Building blocks of the landing page: pixel glyphs, section headings and the ruled frame they sit in. */

export const FOCUS =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1665d8]'

/** A white card lifted out of a ruled frame. */
export const RAISED = 'rounded-[10px] bg-white shadow-[0_1px_2px_rgba(24,24,24,0.06),0_16px_28px_-14px_rgba(24,24,24,0.16)]'

// '#' is a filled pixel.
const GLYPHS = {
  bag: ['..###..', '.#...#.', '#######', '#######', '##.#.##', '###.###', '#######'],
  chat: ['#######', '#######', '#.#.#.#', '#######', '#######', '.##....', '.#.....'],
  card: ['.......', '#######', '#######', '.......', '#######', '#..####', '#######'],
  design: ['...#...', '..###..', '.##.##.', '##.#.##', '.##.##.', '..###..', '...#...'],
  download: ['...#...', '...#...', '.#.#.#.', '..###..', '...#...', '#.....#', '#######'],
  calendar: ['.#...#.', '#######', '#.....#', '#.#.#.#', '#.....#', '#.#.#.#', '#######'],
  cloud: ['.....####.....', '...#######....', '..##########..', '.############.', '##############', '.############.'],
  globe: ['..###..', '.#.#.#.', '#######', '#..#..#', '#######', '.#.#.#.', '..###..'],
  spark: ['..#..', '.....', '#.#.#', '.....', '..#..'],
} as const

export type GlyphName = keyof typeof GLYPHS

export function PixelGlyph({ name, className = '' }: { name: GlyphName; className?: string }) {
  const rows = GLYPHS[name]
  return (
    <svg
      viewBox={`0 0 ${rows[0].length * 4} ${rows.length * 4}`}
      className={`block ${className}`}
      fill="currentColor"
      aria-hidden="true"
    >
      {rows.flatMap((row, y) =>
        [...row].map((pixel, x) =>
          pixel === '#' ? <rect key={`${x}-${y}`} x={x * 4} y={y * 4} width="3.3" height="3.3" /> : null,
        ),
      )}
    </svg>
  )
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="text-sm leading-tight tracking-[-0.02em] text-[#4d4d4d]">
      <span aria-hidden="true">[&nbsp; </span>
      {children}
      <span aria-hidden="true"> &nbsp;]</span>
    </p>
  )
}

export function SectionHead({ eyebrow, title, children }: { eyebrow: string; title: ReactNode; children?: ReactNode }) {
  return (
    <div className="mx-auto max-w-[680px] text-center">
      <Eyebrow>{eyebrow}</Eyebrow>
      <h2 className="mt-3 text-balance text-[34px] font-semibold leading-[1.1] tracking-[-0.03em] sm:text-[48px]">
        {title}
      </h2>
      {children && (
        <p className="mx-auto mt-4 max-w-[54ch] text-balance text-base leading-[1.45] tracking-[-0.02em] sm:text-lg">
          {children}
        </p>
      )}
    </div>
  )
}

export function Section({ id, children, className = '' }: { id?: string; children: ReactNode; className?: string }) {
  return (
    <section
      id={id}
      className={`landing-rule relative scroll-mt-16 border-t border-[#e9e9e9] px-4 py-20 sm:px-7 lg:py-[120px] ${className}`}
    >
      {children}
    </section>
  )
}

function PlusMinus({ open }: { open: boolean }) {
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center border border-[#e2e2e2] bg-white/60"
    >
      <svg viewBox="0 0 16 16" className="h-4 w-4" stroke="currentColor" strokeWidth="1.4">
        <path d={open ? 'M2 8h12' : 'M2 8h12M8 2v12'} />
      </svg>
    </span>
  )
}

/** One row of an accordion. Open rows lift out of the frame. */
export function Disclosure({
  title,
  lead,
  startOpen = false,
  large = false,
  children,
}: {
  title: string
  lead?: string
  startOpen?: boolean
  large?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(startOpen)
  const id = useId()
  return (
    <div className="border-b border-[#e9e9e9] p-1.5 last:border-b-0">
      <div className={open ? RAISED : ''}>
        <h3>
          <button
            type="button"
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls={id}
            className={`flex w-full items-center gap-4 rounded-[10px] px-4 text-left sm:px-5 ${large ? 'py-5' : 'py-3.5'} ${FOCUS}`}
          >
            {lead && (
              <span
                aria-hidden="true"
                className={`rounded-[3px] px-2 py-1.5 text-sm font-medium leading-none tabular-nums sm:mr-6 ${
                  open ? 'bg-[#181818] text-white' : 'bg-[#ececec] text-[#626262]'
                }`}
              >
                {lead}
              </span>
            )}
            <span
              className={`flex-1 font-medium leading-tight tracking-[-0.02em] ${large ? 'text-[22px] sm:text-[28px]' : 'text-lg sm:text-xl'}`}
            >
              {title}
            </span>
            <PlusMinus open={open} />
          </button>
        </h3>
        <div id={id} hidden={!open} className="px-4 pb-5 sm:px-5">
          {children}
        </div>
      </div>
    </div>
  )
}
