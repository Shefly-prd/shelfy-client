import * as Dialog from '@radix-ui/react-dialog'
import { useState } from 'react'
import { confirmOrderPayment, PaymentRequest } from '../lib/api'
import { toast } from '../lib/toast'
import { PRIMARY_BUTTON } from './ui'

/** An order waiting to be paid. Kept in this browser so closing the page doesn't lose it. */
export interface UnpaidOrder {
  reference: string
  total: string
  payment: PaymentRequest
  /** For the downloads, once paid. */
  token?: string
  /** Set once a payment was sent from this wallet. */
  payer?: string
  txHash?: string
  savedAt: number
}

const KEEP_FOR_MS = 24 * 60 * 60 * 1000
const storageKey = (subdomain: string | null) => `shefly-unpaid:${subdomain ?? window.location.host}`

export const loadUnpaidOrder = (subdomain: string | null): UnpaidOrder | null => {
  try {
    const order = JSON.parse(localStorage.getItem(storageKey(subdomain)) || 'null') as UnpaidOrder | null
    return order && Date.now() - order.savedAt < KEEP_FOR_MS ? order : null
  } catch {
    return null
  }
}

export const saveUnpaidOrder = (subdomain: string | null, order: UnpaidOrder | null) => {
  try {
    if (order) localStorage.setItem(storageKey(subdomain), JSON.stringify(order))
    else localStorage.removeItem(storageKey(subdomain))
  } catch {
    // Storage can be blocked. Paying still works while the page stays open.
  }
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

export function UsdcPayment({
  subdomain,
  order,
  onChange,
  onPaid,
  onDismiss,
}: {
  subdomain: string | null
  order: UnpaidOrder
  onChange: (order: UnpaidOrder) => void
  onPaid: () => void
  onDismiss: () => void
}) {
  const [address, setAddress] = useState('')
  const [busy, setBusy] = useState('')
  /** Open while set. The wallet kit draws its list in this element. */
  const [walletList, setWalletList] = useState<HTMLElement | null>(null)
  const testnet = order.payment.network === 'testnet'

  const confirm = async (payer: string, txHash?: string) => {
    setBusy('Confirming payment…')
    for (let attempt = 1; ; attempt++) {
      try {
        await confirmOrderPayment(subdomain, order.reference, { payer, tx_hash: txHash })
        onPaid()
        return
      } catch (err) {
        if (attempt === 4) throw err
        await wait(3000)
      }
    }
  }

  const run = async (action: () => Promise<void>) => {
    try {
      await action()
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setBusy('')
      setWalletList(null)
    }
  }

  const handleConnect = () =>
    run(async () => {
      setBusy('Opening wallets…')
      const { connectWallet } = await import('../lib/stellarPay')
      const list = document.createElement('div')
      setWalletList(list)
      setBusy('Choose your wallet…')
      setAddress(await connectWallet(order.payment, list))
    })

  const handleCloseList = () => void import('../lib/stellarPay').then(({ closeWalletList }) => closeWalletList())

  const handlePay = () =>
    run(async () => {
      setBusy('Waiting for your wallet…')
      const { AlreadyPaidError, pay } = await import('../lib/stellarPay')
      let hash: string | undefined
      try {
        hash = await pay(order.payment, address, (txHash) => {
          onChange({ ...order, payer: address, txHash })
          setBusy('Sending payment…')
        })
      } catch (err) {
        if (!(err instanceof AlreadyPaidError)) throw err
      }
      await confirm(address, hash)
    })

  const handleCheck = () => run(() => confirm(order.payer!, order.txHash))

  return (
    <div className="mb-5 rounded-xl border border-gray-200 bg-gray-50 p-4 text-sm">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold">Order {order.reference}</p>
        <p className="shrink-0 font-bold">{order.total}</p>
      </div>
      <p className="mt-1 text-xs text-gray-600">
        {testnet && 'Test network only: don’t use real money. '}
        Pay from your Stellar wallet with one signature.
      </p>

      {address && (
        <div className="mt-3 flex items-center justify-between gap-3 text-xs">
          <p className="min-w-0 text-gray-600">
            Paying from{' '}
            <span className="font-mono font-medium text-gray-900" title={address}>
              {address.slice(0, 6)}…{address.slice(-6)}
            </span>
          </p>
          <button
            type="button"
            disabled={!!busy}
            onClick={() => setAddress('')}
            className="tap shrink-0 font-semibold underline underline-offset-2 disabled:opacity-50"
          >
            Change
          </button>
        </div>
      )}

      <button
        type="button"
        disabled={!!busy}
        onClick={() => void (address ? handlePay() : handleConnect())}
        className={`${PRIMARY_BUTTON} tap mt-3 w-full px-4 py-2.5 text-sm`}
      >
        {busy || (address ? `Pay ${order.total}` : 'Connect wallet to pay')}
      </button>

      {/* Its own dialog in the page body. The cart panel blocks clicks on anything else outside itself. */}
      <Dialog.Root open={!!walletList} onOpenChange={handleCloseList}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-50 bg-black/50" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-[22rem] -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-2xl shadow-2xl focus:outline-none"
          >
            <Dialog.Title className="sr-only">Connect your wallet</Dialog.Title>
            <div
              ref={(el) => {
                if (el && walletList) el.replaceChildren(walletList)
              }}
              className="[&_.stellar-wallets-kit]:w-full"
            />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>

      {!order.txHash && !busy && (
        <button
          type="button"
          onClick={onDismiss}
          className="tap mt-1 w-full py-1.5 text-xs font-medium text-gray-600 underline underline-offset-2"
        >
          Don’t pay for this order
        </button>
      )}

      {order.txHash && !busy && (
        <button
          type="button"
          onClick={() => void handleCheck()}
          className="tap mt-2 w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-xs font-semibold text-gray-800 hover:bg-gray-50"
        >
          Check payment
        </button>
      )}
    </div>
  )
}
