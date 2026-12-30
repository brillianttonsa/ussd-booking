import type { CloseAction } from '../../api/endpoints'
import type { Order } from '../../api/types'
import { Button, ButtonLink } from '../../components/Button'
import { Icon } from '../../components/Icon'
import { useI18n } from '../../i18n'
import { money, phone } from '../../lib/format'
import { OrderStatusBadge } from './OrderStatusBadge'

interface Props {
  order: Order
  onAction: (action: CloseAction) => void
}

/** One order, with the actions its status allows. */
export function OrderCard({ order, onAction }: Props) {
  const { t, bags, dateTime, timeLeft } = useI18n()
  const waiting = order.status === 'pending'

  return (
    <li className="grid gap-x-6 gap-y-4 rounded-2xl border border-line bg-card p-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]">
      <div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <p className="text-xl font-extrabold">{order.reference}</p>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="mt-1 font-semibold break-words">{order.farmerName}</p>
        <a
          href={`tel:${order.farmerPhone}`}
          className="inline-flex min-h-11 items-center underline underline-offset-4 md:min-h-0"
        >
          {phone(order.farmerPhone)}
        </a>
      </div>

      <div>
        <p className="text-lg font-bold">
          {t('orders.of', {
            bags: bags(order.quantity),
            product: order.productName,
          })}
        </p>
        <p className="mt-1 font-semibold">{money(order.totalTzs)}</p>
        <p className="mt-1 text-sm text-muted">{order.shop.name}</p>
      </div>

      <div className="flex flex-col gap-3 md:items-end">
        <p className="text-sm">
          {waiting ? (
            <>
              <strong>{timeLeft(order.collectBefore)}</strong>{' '}
              {t('orders.until', { date: dateTime(order.collectBefore) })}
            </>
          ) : (
            dateTime(order.updatedAt)
          )}
        </p>
        {waiting && (
          <div className="flex gap-2">
            <Button look="secondary" onClick={() => onAction('cancel')}>
              {t('orders.cancel')}
            </Button>
            <Button className="grow" onClick={() => onAction('collect')}>
              {t('orders.handOver')}
            </Button>
          </div>
        )}
        {order.status === 'collected' && (
          <ButtonLink look="secondary" to={`/orders/${order.id}/receipt`}>
            <Icon name="print" />
            {t('orders.receipt')}
          </ButtonLink>
        )}
      </div>
    </li>
  )
}
