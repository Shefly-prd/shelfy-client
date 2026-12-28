import { FormEvent, useEffect, useState } from 'react'
import { addDomain, getDomains, refreshDomain, removeDomain, StoreDomain } from '../lib/api'
import { toast } from '../lib/toast'
import { ConfirmDialog } from './ConfirmDialog'
import { DASHBOARD_BUTTON } from './ui'

const MAX_DOMAINS = 2 // same as the server, e.g. mybrand.com and www.mybrand.com
const CHECK_EVERY_MS = 20_000

const STATUS = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-800' },
  active: { label: 'Active', className: 'bg-green-50 text-green-800' },
  failed: { label: 'Needs attention', className: 'bg-red-50 text-red-700' },
}

const errorText = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback)

interface DomainSettingsProps {
  storeId: string
  /** False when the shop's plan doesn't include a custom domain. */
  allowed: boolean
  /** The address to show for the shop, or null when no domain is active. */
  onActiveUrl: (url: string | null) => void
}

/** Connect the seller's own domain. Render with key={store.id}. */
export function DomainSettings({ storeId, allowed, onActiveUrl }: DomainSettingsProps) {
  const [domains, setDomains] = useState<StoreDomain[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [hostname, setHostname] = useState('')
  const [busy, setBusy] = useState(false)
  const [removing, setRemoving] = useState<StoreDomain | null>(null)

  useEffect(() => {
    let cancelled = false
    setLoadFailed(false)
    getDomains(storeId)
      .then((list) => !cancelled && setDomains(list))
      .catch(() => !cancelled && setLoadFailed(true))
    return () => {
      cancelled = true
    }
  }, [storeId, attempt])

  const activeUrl = domains?.find((d) => d.status === 'active')?.url ?? null
  const loaded = domains !== null
  useEffect(() => {
    if (loaded) onActiveUrl(activeUrl)
  }, [loaded, activeUrl]) // eslint-disable-line react-hooks/exhaustive-deps

  const replace = (next: StoreDomain) => setDomains((prev) => prev?.map((d) => (d.id === next.id ? next : d)) ?? prev)

  // Keep checking unfinished domains while this page is open.
  const waiting = (domains ?? []).filter((d) => d.status !== 'active').map((d) => d.id).join()
  useEffect(() => {
    if (!waiting) return
    const check = () => {
      if (document.hidden) return
      // A missed check doesn't matter: the next one is seconds away.
      for (const id of waiting.split(',')) refreshDomain(storeId, id).then(replace, () => {})
    }
    check()
    const timer = setInterval(check, CHECK_EVERY_MS)
    return () => clearInterval(timer)
  }, [storeId, waiting])

  const handleAdd = async (event: FormEvent) => {
    event.preventDefault()
    setBusy(true)
    try {
      const added = await addDomain(storeId, hostname.trim())
      setDomains((prev) => [...(prev ?? []), added])
      setHostname('')
      toast.success('Domain added. Now add the DNS record shown below it.')
    } catch (err) {
      toast.error(errorText(err, 'Unable to add this domain.'))
    } finally {
      setBusy(false)
    }
  }

  const handleRemove = async () => {
    if (!removing) return
    setBusy(true)
    try {
      await removeDomain(storeId, removing.id)
      setDomains((prev) => prev?.filter((d) => d.id !== removing.id) ?? prev)
      setRemoving(null)
      toast.success('Domain removed.')
    } catch (err) {
      toast.error(errorText(err, 'Unable to remove this domain.'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section aria-labelledby="custom-domain" className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6">
      <h2 id="custom-domain" className="text-base font-semibold tracking-[-0.02em] text-[#181818]">
        Custom domain
      </h2>
      <p className="mt-1 text-xs text-[#626262]">
        Use a domain you already own, such as www.mybrand.com. Your Shefly address keeps working too.
      </p>

      {!allowed && (
        <p className="mt-3 rounded-[4px] bg-neutral-50 p-3 text-xs text-neutral-800">
          Custom domains are on the Pro plan.{' '}
          {domains?.length ? 'Until you upgrade, your domain sends customers to your Shefly address.' : 'Upgrade above to add yours.'}
        </p>
      )}

      {loadFailed && (
        <p role="alert" className="mt-4 text-xs text-neutral-600">
          We couldn&apos;t load your domains.{' '}
          <button type="button" onClick={() => setAttempt((n) => n + 1)} className="tap font-semibold text-[#1665d8] hover:underline">
            Try again
          </button>
        </p>
      )}
      {!loaded && !loadFailed && <p className="mt-4 text-xs text-[#626262]">Loading your domains…</p>}

      {domains && domains.length > 0 && (
        <ul className="mt-4 space-y-4">
          {domains.map((domain) => (
            <DomainCard key={domain.id} domain={domain} onRemove={() => setRemoving(domain)} />
          ))}
        </ul>
      )}

      {allowed && domains && domains.length < MAX_DOMAINS && (
        <form onSubmit={handleAdd} className="mt-4">
          <label htmlFor="domain-input" className="text-xs font-semibold text-neutral-800">
            {domains.length === 0 ? 'Your domain' : 'Add another domain'}
          </label>
          <div className="mt-1 flex flex-col gap-2 sm:flex-row">
            <input
              id="domain-input"
              value={hostname}
              onChange={(e) => setHostname(e.target.value)}
              placeholder="www.mybrand.com"
              inputMode="url"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              className="h-11 w-full min-w-0 rounded-[4px] border border-neutral-300 bg-white px-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none"
            />
            <button type="submit" disabled={busy || !hostname.trim()} className={`${DASHBOARD_BUTTON} h-11 shrink-0 self-start px-4 text-xs`}>
              {busy && !removing ? 'Adding…' : 'Add domain'}
            </button>
          </div>
        </form>
      )}

      <ConfirmDialog
        open={removing !== null}
        title={`Remove ${removing?.hostname ?? 'this domain'}?`}
        confirmLabel={busy ? 'Removing…' : 'Remove domain'}
        danger
        busy={busy}
        onConfirm={() => void handleRemove()}
        onCancel={() => setRemoving(null)}
      >
        Customers won&apos;t be able to open your shop on this domain. Your Shefly address still works.
      </ConfirmDialog>
    </section>
  )
}

function DomainCard({ domain, onRemove }: { domain: StoreDomain; onRemove: () => void }) {
  const status = STATUS[domain.status]
  const [cname, ...extra] = domain.dns_records
  return (
    <li className="rounded-[6px] border border-[#e9e9e9] p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {domain.status === 'active' ? (
            <a href={domain.url} target="_blank" rel="noopener" className="break-all text-sm font-semibold text-[#1665d8] hover:underline">
              {domain.hostname}
            </a>
          ) : (
            <p className="break-all text-sm font-semibold text-neutral-900">{domain.hostname}</p>
          )}
          <span className={`mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-semibold ${status.className}`}>
            {status.label}
          </span>
        </div>
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Remove ${domain.hostname}`}
          className="tap shrink-0 rounded-[4px] border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold text-neutral-800 hover:bg-neutral-50"
        >
          Remove
        </button>
      </div>

      {domain.status !== 'active' && (
        <div className="mt-3 space-y-3 border-t border-[#e9e9e9] pt-3">
          <p className="text-xs text-neutral-600">{domain.instructions}</p>
          {cname && <DnsRecord record={cname} />}
          {extra.length > 0 && (
            <details className="text-xs text-neutral-600">
              <summary className="tap cursor-pointer py-1 font-semibold text-neutral-800">Still pending after an hour?</summary>
              <p className="my-2">Add this record as well. It proves the domain is yours.</p>
              {extra.map((record) => (
                <DnsRecord key={`${record.type}${record.name}`} record={record} />
              ))}
            </details>
          )}
          {domain.errors.map((error) => (
            <p key={error} className="break-words text-xs text-red-700">
              {error}
            </p>
          ))}
          <p className="text-[11px] text-[#626262]">We check this automatically while this page is open.</p>
        </div>
      )}
    </li>
  )
}

function DnsRecord({ record }: { record: StoreDomain['dns_records'][number] }) {
  const copy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value)
      toast.success(`${label} copied.`)
    } catch {
      toast.error("Your browser didn't allow copying. Select the text instead.")
    }
  }
  return (
    <dl className="space-y-1 rounded-[4px] bg-neutral-50 p-3 text-xs">
      {[
        ['Type', record.type],
        ['Name', record.name],
        ['Target', record.value],
      ].map(([label, value]) => (
        <div key={label} className="flex items-center gap-2">
          <dt className="w-12 shrink-0 text-[#626262]">{label}</dt>
          <dd className="min-w-0 flex-1 break-all font-mono text-neutral-900">{value}</dd>
          {label !== 'Type' && (
            <button
              type="button"
              onClick={() => void copy(label, value)}
              aria-label={`Copy ${label.toLowerCase()}`}
              className="tap inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] text-[#626262] hover:bg-neutral-200 hover:text-neutral-900"
            >
              <span className="material-symbols-rounded text-[16px]" aria-hidden="true">
                content_copy
              </span>
            </button>
          )}
        </div>
      ))}
    </dl>
  )
}
