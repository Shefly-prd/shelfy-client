/** Shown when the seller app can't reach the API. Not a reason to ask for sign-in again. */
export function LoadFailed({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="grid min-h-dvh place-items-center bg-[#f1f2f4] p-6 text-center">
      <div role="alert">
        <p className="text-sm font-semibold text-neutral-800">We couldn’t load your dashboard</p>
        <p className="mt-1 text-xs text-neutral-600">You’re still signed in. Check your internet connection, then try again.</p>
        <button type="button" onClick={onRetry} className="tap mt-4 rounded-[4px] bg-[#181818] px-4 py-2 text-xs font-semibold text-white hover:bg-[#363636]">
          Try again
        </button>
      </div>
    </div>
  )
}
