import * as Dialog from '@radix-ui/react-dialog'
import { ReactNode, useEffect, useState } from 'react'
import { getOrder, OrderDetail, OrderItem } from '../lib/api'
import { formatMoney } from '../lib/money'
import { DASHBOARD_BUTTON } from './ui'

const LINK = 'tap inline-flex items-center break-all font-medium text-[#1665d8] hover:underline'

/** One order in the dashboard's slide-over panel. Render with key={order.id}, inside a Dialog. */
export function OrderDetails({ storeId, order, paid }: { storeId: string; order: OrderItem; paid: ReactNode }) {
  const [detail, setDetail] = useState<OrderDetail | null>(null)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    setError('')
    getOrder(storeId, order.id)
      .then((res) => !cancelled && setDetail(res.order))
      .catch((err) => !cancelled && setError(err instanceof Error ? err.message : 'Unable to load this order.'))
    return () => {
      cancelled = true
    }
  }, [storeId, order.id, attempt])

  return (
    <>
      <div className="sticky top-0 z-10 flex h-14 items-center justify-between gap-3 border-b border-[#e9e9e9] bg-white px-4 sm:px-6">
        <Dialog.Title className="truncate text-lg font-semibold tracking-[-0.02em]">Order #{order.reference}</Dialog.Title>
        <Dialog.Close
          aria-label="Close order"
          className="tap inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-neutral-300 bg-white text-neutral-700 transition hover:bg-neutral-50"
        >
          <span className="material-symbols-rounded text-[18px]" aria-hidden="true">
            close
          </span>
        </Dialog.Close>
      </div>

      <div className="space-y-4 p-4 text-sm sm:p-6">
        <Card title="Customer">
          <dl className="space-y-3">
            <Row label="Name">{order.customer_name}</Row>
            <Row label="Phone number">
              {order.customer_phone ? (
                <span className="flex flex-wrap items-center gap-x-4">
                  <a href={`tel:+${order.customer_phone}`} className={LINK}>
                    +{order.customer_phone}
                  </a>
                  <a
                    href={`https://wa.me/${order.customer_phone}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={LINK}
                  >
                    WhatsApp
                  </a>
                </span>
              ) : (
                'Not given'
              )}
            </Row>
            <Row label="Email address">
              {order.customer_email ? (
                <a href={`mailto:${order.customer_email}`} className={LINK}>
                  {order.customer_email}
                </a>
              ) : (
                <span className="text-[#626262]">Not given</span>
              )}
            </Row>
            {order.delivery_address && (
              <Row label="Address">
                {[order.delivery_address, order.delivery_city, order.delivery_state].filter(Boolean).join(', ')}
              </Row>
            )}
            {order.delivery_landmark && <Row label="Landmark">{order.delivery_landmark}</Row>}
            {order.note && <Row label="Note">{order.note}</Row>}
          </dl>
        </Card>

        <Card title="Items">
          {detail ? (
            <ul className="divide-y divide-[#e9e9e9]">
              {detail.items.map((item) => (
                <li key={item.id} className="flex items-start justify-between gap-3 py-2 first:pt-0">
                  <span className="min-w-0 break-words">
                    {item.quantity} × {item.name}
                    {item.service_location && (
                      <span className="block text-xs text-[#626262]">
                        {item.service_location === 'shop' ? 'At your address' : 'At the customer’s address'}
                      </span>
                    )}
                  </span>
                  <span className="shrink-0">{formatMoney(item.line_total_kobo, order.currency)}</span>
                </li>
              ))}
            </ul>
          ) : error ? (
            <div role="alert">
              <p className="text-neutral-600">{error}</p>
              <button
                type="button"
                onClick={() => setAttempt((n) => n + 1)}
                className={`${DASHBOARD_BUTTON} tap mt-3 px-4 py-2 text-xs`}
              >
                Try again
              </button>
            </div>
          ) : (
            <p className="text-[#626262]">Loading items…</p>
          )}
          <div className="mt-2 flex items-start justify-between gap-3 border-t border-[#e9e9e9] pt-3 font-bold">
            <span>Total</span>
            <div className="text-right">
              {formatMoney(order.total_kobo, order.currency)}
              {paid}
            </div>
          </div>
        </Card>

        <p className="text-xs text-[#626262]">
          Placed {new Date(order.created_at).toLocaleString('en-NG', { dateStyle: 'medium', timeStyle: 'short' })}
        </p>
      </div>
    </>
  )
}

function Card({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-[10px] border border-[#e9e9e9] bg-white p-4 sm:p-5">
      <h3 className="mb-3 text-base font-semibold tracking-[-0.02em] text-neutral-900">{title}</h3>
      {children}
    </section>
  )
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-xs text-[#626262]">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-line break-words text-neutral-900">{children}</dd>
    </div>
  )
}
