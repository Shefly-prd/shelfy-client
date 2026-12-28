import { useEffect, useState } from 'react'
import { BarChart } from '../components/BarChart'
import { PageNotice } from '../components/PageNotice'
import { Select } from '../components/Select'
import { getAnalytics, ShopAnalytics } from '../lib/api'

const PERIODS = [
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
] as const
type Period = (typeof PERIODS)[number]['value']

const DEVICE_NAMES: Record<string, string> = { phone: 'Phone', tablet: 'Tablet', computer: 'Computer' }
const CLICK_NAMES: Record<string, string> = { product: 'Opened a product', cart: 'Added to cart', whatsapp: 'WhatsApp' }
const MAX_COUNTRIES = 8

const regions = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null
const countryName = (code: string) => {
  if (code === 'XX') return 'Unknown'
  try {
    return regions?.of(code) ?? code
  } catch {
    return code
  }
}

const number = (value: number) => value.toLocaleString('en-NG')
// Noon, so the date is the same in every time zone.
const dayName = (day: string) => new Date(`${day}T12:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', timeZone: 'UTC' })

/** Views and clicks on the shop's pages. Render with key={store.id}. */
export function AnalyticsPage({ storeId }: { storeId: string }) {
  const [period, setPeriod] = useState<Period>('30')
  const [showing, setShowing] = useState<'views' | 'clicks'>('views')
  const [data, setData] = useState<ShopAnalytics | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setFailed(false)
    getAnalytics(storeId, period)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [storeId, period, attempt])

  const every = data ? Math.ceil(data.daily.length / 6) : 1
  const countries = data?.countries.slice(0, MAX_COUNTRIES).map((c) => ({ name: countryName(c.name), count: c.count })) ?? []
  const others = data?.countries.slice(MAX_COUNTRIES).reduce((sum, c) => sum + c.count, 0) ?? 0
  if (others > 0) countries.push({ name: 'Other countries', count: others })

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Analytics</h1>
        <Select
          label="Period"
          value={period}
          options={PERIODS}
          onChange={setPeriod}
          className="tap rounded-[4px] border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold"
        />
      </div>

      {failed ? (
        <PageNotice title="We couldn’t load your analytics" action="Try again" onAction={() => setAttempt((n) => n + 1)}>
          Check your internet connection, then try again.
        </PageNotice>
      ) : !data ? (
        <p className="py-12 text-center text-sm text-[#626262]">Loading your analytics…</p>
      ) : (
        <>
          <section aria-label="Views and clicks" className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-2 sm:max-w-md" role="group" aria-label="Show in the chart">
              {(['views', 'clicks'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={showing === kind}
                  onClick={() => setShowing(kind)}
                  className={`tap rounded-[6px] border p-3 text-left ${showing === kind ? 'border-[#181818]' : 'border-[#e9e9e9] hover:bg-neutral-50'}`}
                >
                  <span className="block text-[13px] capitalize text-[#626262]">{kind}</span>
                  <span className="mt-1 block text-[28px] font-medium leading-none tracking-[-0.03em]">{number(data[kind])}</span>
                </button>
              ))}
            </div>
            <BarChart
              label={`${showing === 'views' ? 'Views' : 'Clicks'} each day`}
              format={(value) => `${number(value)} ${value === 1 ? showing.slice(0, -1) : showing}`}
              bars={data.daily.map((d, index) => ({
                key: d.day,
                label: dayName(d.day),
                tick: index % every === Math.floor(every / 2) ? dayName(d.day) : undefined,
                value: d[showing],
              }))}
            />
            <p className="mt-3 text-xs text-[#626262]">
              A view is counted each time a page of your shop is opened, including by you. Clicks are products opened, items added to the
              cart and WhatsApp links.
            </p>
          </section>

          <div className="grid gap-4 md:grid-cols-3">
            <Breakdown title="Countries" empty="No views yet" rows={countries} />
            <Breakdown title="Devices" empty="No views yet" rows={data.devices.map((d) => ({ name: DEVICE_NAMES[d.name] ?? d.name, count: d.count }))} />
            <Breakdown title="Clicks" empty="No clicks yet" rows={data.clicked.map((d) => ({ name: CLICK_NAMES[d.name] ?? d.name, count: d.count }))} />
          </div>
        </>
      )}
    </div>
  )
}

function Breakdown({ title, empty, rows }: { title: string; empty: string; rows: { name: string; count: number }[] }) {
  const total = rows.reduce((sum, row) => sum + row.count, 0)
  return (
    <section aria-label={title} className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-5">
      <h2 className="text-base font-semibold tracking-[-0.02em] text-[#181818]">{title}</h2>
      {rows.length === 0 && <p className="mt-3 text-xs text-[#626262]">{empty}</p>}
      <ul className="mt-3 space-y-3">
        {rows.map((row) => (
          <li key={row.name} className="text-xs">
            <div className="flex items-baseline justify-between gap-3">
              <span className="min-w-0 break-words text-neutral-900">{row.name}</span>
              <span className="shrink-0 text-[#626262]">
                <span className="font-semibold text-neutral-900">{number(row.count)}</span> · {Math.round((row.count / total) * 100)}%
              </span>
            </div>
            <div aria-hidden="true" className="mt-1.5 h-1.5 rounded-full bg-neutral-100">
              <div className="h-full rounded-full bg-[#1665d8]" style={{ width: `max(4px, ${(row.count / total) * 100}%)` }} />
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
