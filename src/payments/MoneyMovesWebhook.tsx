import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, useState } from 'react'
import { MoneyMovesAccount, saveMoneyMovesWebhook, StoreSummary } from '../lib/api'
import { ignoreToasts, toast } from '../lib/toast'
import { DASHBOARD_BUTTON } from '../components/ui'

const SECONDARY_BUTTON =
  'tap inline-flex items-center justify-center rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-800 transition disabled:opacity-50'

const STATE: Record<'none' | NonNullable<MoneyMovesAccount['webhook']>, { label: string; note?: string; bad?: boolean }> = {
  none: { label: 'Not added yet', note: 'Add it so orders show as paid within seconds.' },
  added: { label: 'Added', note: 'Waiting for the first payment.' },
  working: { label: 'Working' },
  mismatch: { label: 'Wrong signing secret', note: 'Copy the secret again from the webhook in Money Moves.', bad: true },
}

/** Shown once a key is saved. Every shop uses the same address, but each webhook has its own signing secret. */
export function MoneyMovesWebhook({
  store,
  account,
  onSaved,
}: {
  store: StoreSummary
  account: MoneyMovesAccount
  onSaved: (store: StoreSummary) => void
}) {
  const [open, setOpen] = useState(false)
  const [secret, setSecret] = useState('')
  const [saving, setSaving] = useState(false)
  const state = STATE[account.webhook ?? 'none']

  const handleSave = async (event: FormEvent) => {
    event.preventDefault()
    setSaving(true)
    try {
      const { moneymoves } = await saveMoneyMovesWebhook(store.id, secret.trim())
      onSaved({ ...store, payments: { ...store.payments, moneymoves } })
      toast.success('Webhook saved.')
      setOpen(false)
      setSecret('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save the webhook.')
    } finally {
      setSaving(false)
    }
  }

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(account.webhook_url)
      toast.success('Webhook address copied.')
    } catch {
      toast.error("Your browser didn't allow copying. Select the address and copy it.")
    }
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-t border-[#e9e9e9] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-xs text-[#626262]">Webhook</p>
          <p className={`mt-0.5 text-sm font-medium ${state.bad ? 'text-red-700' : 'text-neutral-900'}`}>{state.label}</p>
          {state.note && <p className="mt-0.5 text-xs text-[#626262]">{state.note}</p>}
        </div>
        <button type="button" onClick={() => setOpen(true)} className={`${SECONDARY_BUTTON} shrink-0 px-3 py-1.5`}>
          {account.webhook ? 'Edit webhook' : 'Add webhook'}
        </button>
      </div>

      <Dialog.Root
        open={open}
        onOpenChange={(next) => {
          setOpen(next)
          if (!next) setSecret('')
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            onInteractOutside={ignoreToasts}
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] bg-white p-5 text-[#181818] shadow-2xl focus:outline-none sm:p-6"
          >
            <Dialog.Title className="text-lg font-semibold tracking-[-0.02em]">Money Moves webhook</Dialog.Title>
            <form onSubmit={(event) => void handleSave(event)} className="mt-4 space-y-4 text-sm">
              <div>
                <p className="mb-1.5 text-xs font-semibold text-neutral-800">1. Copy this address</p>
                <div className="flex items-center gap-2 rounded-[4px] border border-neutral-300 bg-neutral-50 py-1 pl-3 pr-1">
                  <span className="min-w-0 flex-1 break-all font-mono text-xs text-neutral-900">{account.webhook_url}</span>
                  <button type="button" onClick={() => void copyAddress()} className={`${SECONDARY_BUTTON} shrink-0 px-3 py-1.5`}>
                    Copy
                  </button>
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-neutral-800">2. Add it in Money Moves</p>
                <p className="mt-1 text-xs text-neutral-600">
                  Switch Money Moves to {account.mode} mode. Under Developer portal, Webhooks, add the address and choose the event{' '}
                  <span className="font-mono">payment.successful</span>.
                </p>
              </div>
              <div>
                <label htmlFor="moneymoves-webhook" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                  3. Paste the webhook’s signing secret
                </label>
                <input
                  id="moneymoves-webhook"
                  type="password"
                  value={secret}
                  onChange={(event) => setSecret(event.target.value)}
                  maxLength={250}
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="whsec_…"
                  className="block w-full rounded-[4px] border border-neutral-300 px-3 py-2 font-mono text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Dialog.Close className={`${SECONDARY_BUTTON} px-4 py-2`}>Cancel</Dialog.Close>
                <button type="submit" disabled={saving || !secret.trim()} className={`${DASHBOARD_BUTTON} tap px-4 py-2 text-xs`}>
                  {saving ? 'Saving…' : 'Save'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}
