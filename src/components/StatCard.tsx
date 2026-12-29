import { GlyphName, PixelGlyph, RAISED } from './LandingParts'

/** One number on a dashboard's home page, lifted out of its ruled frame. */
export function StatCard({ glyph, color, label, value }: { glyph: GlyphName; color: string; label: string; value: number | string }) {
  return (
    <div className="border-b border-r border-[#e9e9e9] p-1.5">
      <div className={`flex h-full items-end justify-between gap-4 p-5 ${RAISED}`}>
        <div>
          <p className="text-[13px] text-[#626262]">{label}</p>
          <p className="mt-4 text-[40px] font-medium leading-none tracking-[-0.03em]">{value}</p>
        </div>
        <PixelGlyph name={glyph} className={`h-9 w-9 self-start ${color}`} />
      </div>
    </div>
  )
}
