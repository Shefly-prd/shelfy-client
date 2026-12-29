import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, useState } from 'react'
import { connectMoneyMoves, disconnectMoneyMoves, MoneyMovesAccount, StoreSummary, switchMoneyMoves } from '../lib/api'
import { ignoreToasts, toast } from '../lib/toast'
import { DASHBOARD_BUTTON } from '../components/ui'
import { MoneyMovesWebhook } from './MoneyMovesWebhook'

const SECONDARY_BUTTON =
  'tap inline-flex items-center justify-center rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-800 transition disabled:opacity-50'

/** The Money Moves option's rows: the account's key, then its webhook. */
export function MoneyMovesKey({
  store,
  open,
  onOpenChange,
  onSaved,
}: {
  store: StoreSummary
  /** 'switch-on' when the seller opened it with the switch, so saving a key also turns Money Moves on. */
  open: 'add' | 'switch-on' | null
  onOpenChange: (open: 'add' | null) => void
  onSaved: (store: StoreSummary) => void
}) {
  const account = store.payments.moneymoves ?? null
  const [key, setKey] = useState('')
  const [busy, setBusy] = useState<'save' | 'remove' | null>(null)

  const run = async (action: 'save' | 'remove', request: Promise<{ moneymoves: MoneyMovesAccount | null }>) => {
    setBusy(action)
    try {
      const { moneymoves } = await request
      onSaved({ ...store, payments: { ...store.payments, moneymoves } })
      toast.success(
        !moneymoves
          ? 'Money Moves removed. You arrange payment on WhatsApp again.'
          : moneymoves.on === false
            ? 'Key saved. Turn Money Moves on when you’re ready.'
            : 'Money Moves connected. Customers can pay at checkout.',
      )
      onOpenChange(null)
      setKey('')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save your Money Moves key.')
    } finally {
      setBusy(null)
    }
  }

  const handleSave = (event: FormEvent) => {
    event.preventDefault()
    const switchOn = open === 'switch-on'
    const saved = connectMoneyMoves(store.id, key.trim()).then((res) => (switchOn ? switchMoneyMoves(store.id, true) : res))
    void run('save', saved)
  }

  return (
    <>
      <div className="flex items-center justify-between gap-3 border-t border-[#e9e9e9] px-4 py-3 sm:px-5">
        <div className="min-w-0">
          <p className="text-xs text-[#626262]">Money Moves account</p>
          <p className="mt-0.5 break-words text-sm font-medium text-neutral-900">{account ? account.name || 'Connected' : 'Not connected yet'}</p>
          {account?.failing && (
            <p className="mt-0.5 text-xs font-medium text-red-700">
              Money Moves refused this key, so customers can’t pay online. Add a new one.
            </p>
          )}
          {account?.mode === 'test' && !account.failing && (
            <p className="mt-0.5 text-xs font-medium text-amber-800">Test key: no real money. Use a live key to get paid.</p>
          )}
        </div>
        <button type="button" onClick={() => onOpenChange('add')} className={`${SECONDARY_BUTTON} shrink-0 px-3 py-1.5`}>
          {account ? 'Change key' : 'Add key'}
        </button>
      </div>

      {account && <MoneyMovesWebhook store={store} account={account} onSaved={onSaved} />}

      <Dialog.Root
        open={open !== null}
        onOpenChange={(next) => {
          onOpenChange(next ? 'add' : null)
          if (!next) setKey('')
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
          <Dialog.Content
            aria-describedby={undefined}
            onInteractOutside={ignoreToasts}
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] bg-white p-5 text-[#181818] shadow-2xl focus:outline-none sm:p-6"
          >
            <Dialog.Title className="text-lg font-semibold tracking-[-0.02em]">{account ? 'Change Money Moves key' : 'Connect Money Moves'}</Dialog.Title>
            <form onSubmit={handleSave} className="mt-4">
              <label htmlFor="moneymoves-key" className="mb-1.5 block text-xs font-semibold text-neutral-800">
                Secret key
              </label>
              <input
                id="moneymoves-key"
                type="password"
                value={key}
                onChange={(event) => setKey(event.target.value)}
                maxLength={250}
                autoComplete="off"
                spellCheck={false}
                placeholder="sk_live_…"
                aria-describedby="moneymoves-key-help"
                className="block w-full rounded-[4px] border border-neutral-300 px-3 py-2 font-mono text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
              />
              <p id="moneymoves-key-help" className="mt-1.5 text-xs text-[#626262]">
                Copy it from Money Moves, under Developer portal, API keys. We encrypt it and never show it again.
                Customers’ money goes straight to your account.
              </p>
              <div className="mt-5 flex flex-wrap justify-end gap-2">
                {account && (
                  <button
                    type="button"
                    disabled={!!busy}
                    onClick={() =>
                      void run('remove', disconnectMoneyMoves(store.id))
                    }
                    className={`${SECONDARY_BUTTON} mr-auto px-4 py-2`}
                  >
                    {busy === 'remove' ? 'Removing…' : 'Remove'}
                  </button>
                )}
                <Dialog.Close className={`${SECONDARY_BUTTON} px-4 py-2`}>Cancel</Dialog.Close>
                <button type="submit" disabled={!!busy || !key.trim()} className={`${DASHBOARD_BUTTON} tap px-4 py-2 text-xs`}>
                  {busy === 'save' ? 'Checking…' : 'Save'}
                </button>
              </div>
            </form>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  )
}
