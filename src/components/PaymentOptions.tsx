import * as Dialog from '@radix-ui/react-dialog'
import { FormEvent, ReactNode, useState } from 'react'
import { StoreSummary, switchMoneyMoves, updatePayments } from '../lib/api'
import { MoneyMovesKey } from '../payments/MoneyMovesKey'
import { Currency, CURRENCY_NAME } from '../lib/money'
import { MONEY_MOVES_URL } from '../lib/site'
import { ignoreToasts, toast } from '../lib/toast'
import { Switch } from './Switch'
import { DASHBOARD_BUTTON } from './ui'

const SECONDARY_BUTTON =
  'tap inline-flex items-center justify-center rounded-[4px] border border-neutral-300 bg-white hover:bg-neutral-50 text-xs font-semibold text-neutral-800 transition'

interface PaymentOptionsProps {
  store: StoreSummary
  /** How many of the shop's products are priced in each currency. */
  priced: Record<Currency, number>
  onSaved: (store: StoreSummary) => void
}

/**
 * The dashboard's Payment options page. The options that are on set the shop's currency.
 * Render with key={store.id}.
 */
export function PaymentOptions({ store, priced, onSaved }: PaymentOptionsProps) {
  const { network, stellar_address: wallet } = store.payments
  const [editing, setEditing] = useState(false)
  const [switchTo, setSwitchTo] = useState<Currency | null>(null)
  const [address, setAddress] = useState('')
  const [saving, setSaving] = useState(false)
  const moneyMoves = store.payments.moneymoves
  const moneyMovesOn = !!moneyMoves && moneyMoves.on !== false
  const [keyOpen, setKeyOpen] = useState<'add' | 'switch-on' | null>(null)
  const testnet = network === 'testnet'
  // USDC can't be turned on for now. A shop already selling in it keeps its controls.
  const usdcSoon = store.currency !== 'USDC'
  const other: Currency = store.currency === 'USDC' ? 'NGN' : 'USDC'

  const save = async (currency: Currency, stellarAddress: string | null, message: string) => {
    setSaving(true)
    try {
      const res = await updatePayments(store.id, { currency, stellar_address: stellarAddress })
      onSaved(res.store)
      toast.success(message)
      return true
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save your payment options.')
      return false
    } finally {
      setSaving(false)
    }
  }

  const openEditor = () => {
    setAddress(wallet || '')
    setEditing(true)
  }

  const handleMoneyMoves = async () => {
    if (!moneyMoves) return setKeyOpen('switch-on')
    setSaving(true)
    try {
      const { moneymoves } = await switchMoneyMoves(store.id, !moneyMovesOn)
      onSaved({ ...store, payments: { ...store.payments, moneymoves } })
      toast.success(moneyMovesOn ? 'Money Moves is off. You arrange payment on WhatsApp.' : 'Money Moves is on. Customers can pay at checkout.')
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Unable to save your payment options.')
    } finally {
      setSaving(false)
    }
  }

  // For shops in USDC: flipping either switch means moving to the other currency.
  const handleToggle = () => {
    if (other === 'USDC' && !wallet) openEditor()
    else setSwitchTo(other)
  }

  const handleSwitch = async () => {
    if (switchTo && (await save(switchTo, wallet, `Your shop now sells in ${CURRENCY_NAME[switchTo]}.`))) {
      setSwitchTo(null)
    }
  }

  const handleWallet = async (event: FormEvent) => {
    event.preventDefault()
    const value = address.trim()
    // A secret key must never leave this page.
    if (/^S[A-Z2-7]{55}$/i.test(value)) {
      setAddress('')
      toast.error("That's a secret key. Never share it. Enter your public address, which starts with G.")
      return
    }
    if (!value) {
      toast.error('Enter your Stellar wallet address.')
      return
    }
    if (await save(store.currency, value, 'Wallet address saved.')) setEditing(false)
  }

  const copyAddress = async () => {
    try {
      await navigator.clipboard.writeText(wallet || '')
      toast.success('Wallet address copied.')
    } catch {
      toast.error("Your browser didn't allow copying. Open Edit to select the address.")
    }
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Payment options</h1>
        <p className="mt-1 text-xs text-[#626262]">
          {usdcSoon
            ? `How customers pay ${store.name}. More ways to pay are coming soon.`
            : `Choose how customers pay ${store.name}. It also sets the currency of your prices, so one option is on at a time.`}
        </p>
      </div>

      <ul className="space-y-3">
        <OptionCard
          logo={<NairaLogo />}
          name="Money Moves"
          description={
            moneyMovesOn
              ? 'Prices in ₦, paid at checkout straight to your Money Moves account.'
              : 'Prices in ₦. Turn this on so customers can pay at checkout. Until then, you arrange payment on WhatsApp.'
          }
          on={usdcSoon && moneyMovesOn}
          disabled={saving}
          onToggle={usdcSoon ? () => void handleMoneyMoves() : handleToggle}
          link={{ href: MONEY_MOVES_URL, label: 'Visit the Money Moves website' }}
        >
          <MoneyMovesKey store={store} open={keyOpen} onOpenChange={setKeyOpen} onSaved={onSaved} />
        </OptionCard>
        <OptionCard
          logo={<UsdcLogo />}
          name="USDC on Stellar"
          description={
            usdcSoon
              ? 'Prices in USDC, paid at checkout straight to your wallet.'
              : testnet
              ? 'Prices in USDC, paid at checkout. Test network only: no real money.'
              : 'Prices in USDC, paid at checkout straight to your wallet.'
          }
          on={store.currency === 'USDC'}
          soon={usdcSoon}
          disabled={saving}
          onToggle={usdcSoon ? undefined : handleToggle}
        >
          {!usdcSoon && <div className="flex items-center justify-between gap-3 border-t border-[#e9e9e9] px-4 py-3 sm:px-5">
            <div className="min-w-0">
              <p className="text-xs text-[#626262]">Payout wallet</p>
              {wallet ? (
                <div className="flex items-center gap-1">
                  <p className="font-mono text-sm font-medium text-neutral-900" title={wallet}>
                    <span aria-hidden="true">
                      {wallet.slice(0, 6)}…{wallet.slice(-6)}
                    </span>
                    <span className="sr-only">{wallet}</span>
                  </p>
                  <button
                    type="button"
                    onClick={() => void copyAddress()}
                    aria-label="Copy wallet address"
                    className="tap inline-flex h-8 w-8 items-center justify-center rounded-[4px] text-[#626262] transition hover:bg-neutral-100 hover:text-neutral-900"
                  >
                    <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                      content_copy
                    </span>
                  </button>
                </div>
              ) : (
                <p className="mt-0.5 text-sm font-medium text-neutral-900">Not added yet</p>
              )}
            </div>
            <button
              type="button"
              onClick={openEditor}
              aria-label={wallet ? 'Edit payout wallet' : 'Add payout wallet'}
              className={`${SECONDARY_BUTTON} shrink-0 px-3 py-1.5`}
            >
              {wallet ? 'Edit' : 'Add wallet'}
            </button>
          </div>}
        </OptionCard>
      </ul>

      <Modal
        open={editing}
        onOpenChange={setEditing}
        title={wallet ? 'Edit payout wallet' : 'Add payout wallet'}
      >
        <form onSubmit={(event) => void handleWallet(event)} className="mt-4">
          <label htmlFor="stellar-address" className="mb-1.5 block text-xs font-semibold text-neutral-800">
            Stellar wallet address
          </label>
          {/* Wraps, so the whole address can be checked on a phone. */}
          <textarea
            id="stellar-address"
            rows={3}
            value={address}
            onChange={(event) => setAddress(event.target.value.replace(/\s/g, ''))}
            maxLength={100}
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            placeholder="G…"
            aria-describedby="stellar-address-help"
            className="block w-full resize-none break-all rounded-[4px] border border-neutral-300 px-3 py-2 font-mono text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
          />
          <p id="stellar-address-help" className="mt-1.5 text-xs text-[#626262]">
            Your public address, starting with G. It needs a USDC trustline on{' '}
            {testnet ? 'the Stellar test network' : 'Stellar'}, which we check when you save. Shefly keeps 2% of each
            payment, up to 10 USDC.
          </p>
          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close className={`${SECONDARY_BUTTON} px-4 py-2`}>Cancel</Dialog.Close>
            <button
              type="submit"
              disabled={saving || address === (wallet || '')}
              className={`${DASHBOARD_BUTTON} tap px-4 py-2 text-xs`}
            >
              {saving ? 'Checking…' : 'Save'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={switchTo !== null}
        onOpenChange={(open) => {
          if (!open) setSwitchTo(null)
        }}
        title={`Sell in ${CURRENCY_NAME[other]}?`}
      >
        <div className="mt-2 space-y-2 text-sm text-neutral-600">
          <p>
            {other === 'USDC'
              ? 'Your prices, cart and checkout will use USDC, and customers will pay from a Stellar wallet.'
              : moneyMoves
                ? 'Your prices, cart and checkout will use naira, and customers will pay with Money Moves.'
                : 'Your prices, cart and checkout will use naira. You arrange payment on WhatsApp until you add your Money Moves key.'}
          </p>
          {priced[store.currency] > 0 && (
            <p className="font-medium text-neutral-900">
              {priced[store.currency] === 1
                ? `1 product is priced in ${CURRENCY_NAME[store.currency]}. We’ll convert it to ${CURRENCY_NAME[other]} at the current rate. You can set your own price any time.`
                : `${priced[store.currency]} products are priced in ${CURRENCY_NAME[store.currency]}. We’ll convert them to ${CURRENCY_NAME[other]} at the current rate. You can set your own prices any time.`}
            </p>
          )}
          <p>Past orders keep the currency they were placed in.</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Dialog.Close className={`${SECONDARY_BUTTON} px-4 py-2`}>Cancel</Dialog.Close>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSwitch()}
            className={`${DASHBOARD_BUTTON} tap px-4 py-2 text-xs`}
          >
            {saving ? 'Switching…' : `Sell in ${CURRENCY_NAME[other]}`}
          </button>
        </div>
      </Modal>
    </div>
  )
}

function OptionCard({
  logo,
  name,
  description,
  on,
  soon,
  disabled,
  onToggle,
  link,
  children,
}: {
  logo: ReactNode
  name: string
  description: string
  on: boolean
  soon?: boolean
  disabled: boolean
  /** Left out when the option can't be switched. */
  onToggle?: () => void
  link?: { href: string; label: string }
  children?: ReactNode
}) {
  return (
    <li className="rounded-[10px] border border-[#e9e9e9] bg-white">
      <div className="flex items-center gap-3 p-4 sm:gap-4 sm:p-5">
        {logo}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2 className="text-base font-semibold tracking-[-0.02em] text-neutral-900">{name}</h2>
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                on ? 'bg-[#cdfee1] text-[#0c5132]' : 'bg-neutral-200 text-neutral-700'
              }`}
            >
              {soon ? 'Coming soon' : on ? 'On' : 'Off'}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#626262]">{description}</p>
          {link && (
            <a
              href={link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-1 inline-block text-xs font-semibold text-neutral-900 underline underline-offset-2"
            >
              {link.label}
            </a>
          )}
        </div>
        {onToggle && <Switch checked={on} label={`Accept ${name}`} disabled={disabled} onChange={onToggle} />}
      </div>
      {children}
    </li>
  )
}

function Modal({
  open,
  onOpenChange,
  title,
  children,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  children: ReactNode
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={ignoreToasts}
          className="fixed left-1/2 top-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-[10px] bg-white p-5 sm:p-6 text-[#181818] shadow-2xl focus:outline-none"
        >
          <Dialog.Title className="text-lg font-semibold tracking-[-0.02em]">{title}</Dialog.Title>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

function NairaLogo() {
  return (
    <span
      aria-hidden="true"
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#008751] text-2xl font-semibold tracking-[-0.03em] text-white"
    >
      ₦
    </span>
  )
}

function UsdcLogo() {
  return (
    <svg viewBox="0 0 40 40" className="h-10 w-10 shrink-0" aria-hidden="true">
      <circle cx="20" cy="20" r="20" fill="#2775CA" />
      <g fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round">
        <path d="M15.5 7.8a13 13 0 0 0 0 24.4M24.5 7.8a13 13 0 0 1 0 24.4" />
        <path d="M24 16.2c-.5-1.7-2-2.6-4-2.6-2.3 0-4 1.1-4 3 0 4.4 8.2 2.2 8.2 6.7 0 2-1.8 3.1-4.2 3.1-2.2 0-3.8-1-4.2-2.8M20 11.4v2.2M20 26.4v2.2" />
      </g>
    </svg>
  )
}
