import { useEffect, useState } from 'react'

export const initialOf = (name: string) => (name.match(/[\p{L}\p{N}]/u)?.[0] || 'S').toUpperCase()

type LogoState = 'loading' | 'square' | 'wide' | 'failed'

/** The shop's logo, or a monogram of its name when there is no logo or it doesn't load. Also sets the tab icon. */
export function StoreLogo({ name, logoUrl }: { name: string; logoUrl: string | null }) {
  const [state, setState] = useState<LogoState>('loading')
  const initial = initialOf(name)
  const showImage = !!logoUrl && state !== 'failed'

  // A wide logo is unreadable at tab size, so those shops get the monogram there.
  useTabIcon(logoUrl && state === 'square' ? logoUrl : monogramIcon(initial))

  if (!showImage) {
    return (
      <span
        aria-hidden="true"
        className="inline-flex h-9 w-9 shrink-0 select-none items-center justify-center rounded-[10px] bg-gradient-to-b from-[#363a44] to-[#16181d] text-base font-bold leading-none text-white shadow-sm ring-1 ring-inset ring-white/15"
      >
        {initial}
      </span>
    )
  }

  return (
    <span
      className={`inline-flex h-9 shrink-0 items-center justify-center overflow-hidden ${
        state === 'wide' ? 'max-w-[140px]' : 'w-9 rounded-[10px] bg-white shadow-sm ring-1 ring-inset ring-gray-200'
      }`}
    >
      <img
        src={logoUrl}
        alt=""
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget
          setState(naturalWidth > naturalHeight * 1.5 ? 'wide' : 'square')
        }}
        onError={() => setState('failed')}
        className={state === 'wide' ? 'h-full w-auto max-w-full object-contain' : 'h-full w-full object-contain'}
      />
    </span>
  )
}

function monogramIcon(initial: string) {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="16" fill="#16181d"/>' +
    `<text x="32" y="45" text-anchor="middle" font-family="Inter,Arial,sans-serif" font-size="38" font-weight="700" fill="#fff">${initial}</text></svg>`
  return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

function useTabIcon(href: string) {
  useEffect(() => {
    const link = document.createElement('link')
    link.rel = 'icon'
    link.href = href
    document.head.append(link)
    return () => link.remove()
  }, [href])
}
