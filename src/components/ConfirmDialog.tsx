import * as Dialog from '@radix-ui/react-dialog'
import { ReactNode } from 'react'
import { ignoreToasts } from '../lib/toast'

interface ConfirmDialogProps {
  open: boolean
  title: string
  children?: ReactNode
  confirmLabel: string
  cancelLabel?: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onCancel: () => void
}

/** Asks before doing something. Centred over the whole page, also when opened from a side panel. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(next) => {
        if (!next && !busy) onCancel()
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          role="alertdialog"
          aria-describedby={undefined}
          onInteractOutside={ignoreToasts}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] bg-white p-5 text-[#181818] shadow-2xl focus:outline-none sm:p-6"
        >
          <Dialog.Title className="break-words text-lg font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
          {children && <div className="mt-2 text-sm text-neutral-600">{children}</div>}
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close
              disabled={busy}
              className="tap rounded-[4px] border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 transition hover:bg-neutral-50 disabled:opacity-50"
            >
              {cancelLabel}
            </Dialog.Close>
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              className={`tap rounded-[4px] px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-50 ${
                danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#181818] hover:bg-[#363636]'
              }`}
            >
              {confirmLabel}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
