import { useSyncExternalStore } from 'react'
import { createPortal } from 'react-dom'

interface Toast {
  id: number
  kind: 'success' | 'error'
  message: string
}

// One at a time: a new message replaces the last, so an old error never sits next to a newer success.
let current: Toast | null = null
let timer: ReturnType<typeof setTimeout> | undefined
let nextId = 1
const listeners = new Set<() => void>()

const set = (toast: Toast | null) => {
  current = toast
  listeners.forEach((listener) => listener())
}

const show = (kind: Toast['kind'], message: string, duration: number) => {
  clearTimeout(timer)
  set({ id: nextId++, kind, message })
  timer = setTimeout(() => set(null), duration)
}

const dismiss = () => {
  clearTimeout(timer)
  set(null)
}

export const toast = {
  success: (message: string, duration = 5000) => show('success', message, duration),
  error: (message: string, duration = 8000) => show('error', message, duration),
  dismiss,
}

/** For Dialog.Content's onInteractOutside: tapping a toast shouldn't close the dialog under it. */
export const ignoreToasts = (event: CustomEvent<{ originalEvent: Event }> & { preventDefault: () => void }) => {
  const target = event.detail.originalEvent.target
  if (target instanceof Element && target.closest('[data-toaster]')) event.preventDefault()
}

const subscribe = (listener: () => void) => {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

/** Shows messages: bottom centre on phones, top left on larger screens. Render once per app. */
export function Toaster() {
  const item = useSyncExternalStore(subscribe, () => current)

  return createPortal(
    <div
      data-toaster=""
      aria-live="polite"
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[100] flex justify-center sm:inset-x-auto sm:bottom-auto sm:left-4 sm:top-4"
    >
      {item && (
        <div
          key={item.id}
          data-kind={item.kind}
          className={`pointer-events-auto flex w-full max-w-sm items-start gap-2.5 rounded-xl border bg-white py-1.5 pl-4 pr-1.5 text-sm text-[#111317] shadow-lg sm:w-96 ${
            item.kind === 'error' ? 'border-red-200' : 'border-gray-200'
          }`}
        >
          <span
            aria-hidden="true"
            className={`material-symbols-rounded mt-2.5 shrink-0 text-[20px] ${
              item.kind === 'error' ? 'text-red-600' : 'text-emerald-600'
            }`}
          >
            {item.kind === 'error' ? 'error' : 'check_circle'}
          </span>
          <p className="min-w-0 flex-1 break-words py-2.5 leading-5">{item.message}</p>
          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss message"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
              close
            </span>
          </button>
        </div>
      )}
    </div>,
    document.body,
  )
}
