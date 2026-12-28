import { useEffect, useState } from 'react'
import { BarChart } from '../components/BarChart'
import { PageNotice } from '../components/PageNotice'
import { Select } from '../components/Select'
import { getReports, ShopReports } from '../lib/api'
import { Currency, formatMoney } from '../lib/money'

const monthName = (month: string, style: 'long' | 'short' = 'long') =>
  new Date(`${month}-15T12:00:00Z`).toLocaleDateString('en-NG', {
    month: style,
    ...(style === 'long' ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  })

interface ReportsPageProps {
  storeId: string
  currency: Currency
  /** False when the shop's plan doesn't include reports. */
  allowed: boolean
  onUpgrade: () => void
}

/** Sales, orders and best sellers for each month. Render with key={store.id}. */
export function ReportsPage({ storeId, currency, allowed, onUpgrade }: ReportsPageProps) {
  const [month, setMonth] = useState('')
  const [data, setData] = useState<ShopReports | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!allowed) return
    let cancelled = false
    setFailed(false)
    getReports(storeId, month)
      .then((res) => !cancelled && setData(res))
      .catch(() => !cancelled && setFailed(true))
    return () => {
      cancelled = true
    }
  }, [storeId, month, allowed, attempt])

  const salesOf = (m: ShopReports['months'][number]) =>
    m.sales.length ? m.sales.map((s) => formatMoney(s.total_kobo, s.currency)).join(' + ') : formatMoney(0, currency)
  const chosen = data?.months.find((m) => m.month === data.month)

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.03em] text-[#181818]">Reports</h1>
        {allowed && data && (
          <Select
            label="Month"
            value={month || data.month}
            options={[...data.months].reverse().map((m) => ({ value: m.month, label: monthName(m.month) }))}
            onChange={setMonth}
            className="tap rounded-[4px] border border-neutral-300 bg-white px-3 py-1.5 text-xs font-semibold"
          />
        )}
      </div>

      {!allowed ? (
        <PageNotice title="Reports are on the Pro plan" action="See plans" onAction={onUpgrade}>
          See each month’s sales, how many orders came in and what sold best.
        </PageNotice>
      ) : failed ? (
        <PageNotice title="We couldn’t load your reports" action="Try again" onAction={() => setAttempt((n) => n + 1)}>
          Check your internet connection, then try again.
        </PageNotice>
      ) : !data || !chosen ? (
        <p className="py-12 text-center text-sm text-[#626262]">Loading your reports…</p>
      ) : (
        <>
          <section aria-label={monthName(chosen.month)} className="grid gap-4 sm:grid-cols-3">
            <Figure label="Total sales" value={salesOf(chosen)} />
            <Figure label="Orders received" value={chosen.orders.toLocaleString('en-NG')} />
            <Figure label="Orders sold" value={chosen.sold.toLocaleString('en-NG')} />
          </section>
          <p className="text-xs text-[#626262]">
            Sales count orders you have confirmed or fulfilled, and orders paid online. Pending and cancelled orders and test payments aren’t
            sales.
          </p>

          <section aria-labelledby="best-sellers" className="overflow-hidden rounded-[10px] border border-[#e9e9e9] bg-white">
            <h2 id="best-sellers" className="p-4 text-base font-semibold tracking-[-0.02em] text-[#181818]">
              Best sellers in {monthName(chosen.month)}
            </h2>
            {data.best_sellers.length === 0 ? (
              <p className="border-t border-[#e9e9e9] px-4 py-8 text-center text-xs text-[#626262]">Nothing sold in this month.</p>
            ) : (
              <table className="w-full border-t border-[#e9e9e9] text-left text-xs">
                <thead className="border-b border-[#e9e9e9] bg-neutral-50 text-[#626262]">
                  <tr>
                    <th className="px-4 py-3">Product</th>
                    <th className="px-4 py-3 text-right">Sold</th>
                    <th className="px-4 py-3 text-right">Sales</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e9e9e9]">
                  {data.best_sellers.map((item, index) => (
                    <tr key={index}>
                      <td className="px-4 py-3 font-semibold text-neutral-900 [overflow-wrap:anywhere]">{item.name}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{item.quantity.toLocaleString('en-NG')}</td>
                      <td className="whitespace-nowrap px-4 py-3 text-right tabular-nums">{formatMoney(item.total_kobo, item.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>

          <section aria-labelledby="each-month" className="overflow-hidden rounded-[10px] border border-[#e9e9e9] bg-white">
            <div className="p-4 sm:p-6">
              <h2 id="each-month" className="text-base font-semibold tracking-[-0.02em] text-[#181818]">
                {currency === 'USDC' ? 'USDC' : 'Naira'} sales each month
              </h2>
              <BarChart
                label="Sales each month"
                format={(value) => formatMoney(value, currency)}
                bars={data.months.map((m) => ({
                  key: m.month,
                  label: monthName(m.month),
                  tick: monthName(m.month, 'short').slice(0, 3),
                  value: m.sales.find((s) => s.currency === currency)?.total_kobo ?? 0,
                }))}
              />
            </div>
            <table className="w-full border-t border-[#e9e9e9] text-left text-xs">
              <thead className="border-b border-[#e9e9e9] bg-neutral-50 text-[#626262]">
                <tr>
                  <th className="px-4 py-3">Month</th>
                  <th className="px-4 py-3 text-right">Orders</th>
                  <th className="px-4 py-3 text-right">Sales</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e9e9e9]">
                {[...data.months].reverse().map((m) => (
                  <tr key={m.month}>
                    <td className="px-4 py-3 font-semibold text-neutral-900">{monthName(m.month)}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{m.orders.toLocaleString('en-NG')}</td>
                    <td className="px-4 py-3 text-right tabular-nums">{salesOf(m)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        </>
      )}
    </div>
  )
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-5">
      <p className="text-[13px] text-[#626262]">{label}</p>
      <p className="mt-2 break-words text-2xl font-medium tracking-[-0.03em] text-[#181818]">{value}</p>
    </div>
  )
}
