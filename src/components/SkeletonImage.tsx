import { useState } from 'react'

export const SKELETON = 'animate-pulse bg-gray-300/70 motion-reduce:animate-none'

/** An image with a pulsing placeholder until it has loaded, and an icon if it can't. Give it a size with className. */
export function SkeletonImage(props: { src: string; alt?: string; lazy?: boolean; className: string; imageClass?: string }) {
  // Keyed, so a different picture starts loading afresh.
  return <Loading key={props.src} {...props} />
}

function Loading({ src, alt = '', lazy, className, imageClass = 'object-cover' }: Parameters<typeof SkeletonImage>[0]) {
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading')
  return (
    <span className={`relative flex items-center justify-center overflow-hidden ${className}`}>
      {state === 'loading' && <span data-skeleton="" aria-hidden="true" className={`absolute inset-0 ${SKELETON}`} />}
      {state === 'failed' ? (
        <span role="img" aria-label={alt || undefined} className="material-symbols-rounded text-[24px] text-gray-400">
          broken_image
        </span>
      ) : (
        <img
          // Cached pictures can finish before React listens for them.
          ref={(img) => {
            if (img?.complete && img.naturalWidth > 0) setState('loaded')
          }}
          src={src}
          alt={alt}
          loading={lazy ? 'lazy' : 'eager'}
          onLoad={() => setState('loaded')}
          onError={() => setState('failed')}
          className={`h-full w-full transition-opacity duration-300 ${state === 'loaded' ? '' : 'opacity-0'} ${imageClass}`}
        />
      )}
    </span>
  )
}
