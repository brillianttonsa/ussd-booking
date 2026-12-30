import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router'
import type { CloseAction } from '../../api/endpoints'
import type { Order, OrderStatus } from '../../api/types'
import { Button } from '../../components/Button'
import { PageHead } from '../../components/Card'
import { Empty, LoadError, Loading } from '../../components/Notice'
import { Pager } from '../../components/Pager'
import { Segments } from '../../components/Segments'
import { useI18n } from '../../i18n'
import { CancelDialog } from './CancelDialog'
import { HandOverDialog } from './HandOverDialog'
import { OrderCard } from './OrderCard'
import { useOrders } from './useOrders'

const FILTERS = ['pending', 'collected', 'cancelled', 'expired', ''] as const

export function OrdersPage() {
  const { t } = useI18n()
  // The overview links here with ?search=MK-... to open one order.
  const [params] = useSearchParams()
  const [text, setText] = useState(params.get('search') ?? '')
  const [search, setSearch] = useState(text)
  const [status, setStatus] = useState<OrderStatus | ''>('pending')
  const [page, setPage] = useState(1)
  const [open, setOpen] = useState<{
    order: Order
    action: CloseAction
  } | null>(null)

  // Search shortly after typing stops, not on every letter.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(text.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(timer)
  }, [text])

  // A search looks through every status: the code may belong to an old order.
  const orders = useOrders({ status: search ? '' : status, search, page })
  const closeDialog = () => setOpen(null)

  return (
    <>
      <PageHead title={t('nav.orders')} intro={t('orders.intro')} />

      <label htmlFor="search" className="block font-semibold">
        {t('orders.search')}
      </label>
      <input
        id="search"
        type="search"
        value={text}
        maxLength={40}
        onChange={(event) => setText(event.target.value)}
        placeholder={t('orders.searchHint')}
        autoComplete="off"
        className="mt-1 h-14 w-full rounded-xl border-2 border-brand bg-card px-4 text-xl font-semibold placeholder:font-normal placeholder:text-muted"
      />

      <div className="my-5">
        {search ? (
          <p className="text-muted" role="status">
            {orders.data && !orders.isPlaceholderData
              ? t('orders.found', { count: orders.data.total, search })
              : t('orders.searching')}
          </p>
        ) : (
          <Segments
            label={t('orders.filter')}
            value={status}
            options={FILTERS.map((value) => ({
              value,
              text: t(`status.${value || 'all'}`),
            }))}
            onChange={(value) => {
              setStatus(value)
              setPage(1)
            }}
          />
        )}
      </div>

      {orders.isPending ? (
        <Loading />
      ) : orders.isError ? (
        <LoadError error={orders.error} onRetry={() => orders.refetch()} />
      ) : orders.data.items.length > 0 ? (
        <ul className="space-y-3">
          {orders.data.items.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              onAction={(action) => setOpen({ order, action })}
            />
          ))}
        </ul>
      ) : page > 1 ? (
        // The last order on this page was just closed.
        <Empty title={t('orders.emptyPage')}>
          <Button look="secondary" onClick={() => setPage(1)}>
            {t('orders.firstPage')}
          </Button>
        </Empty>
      ) : !search && status === 'pending' ? (
        <Empty title={t('orders.noneWaiting')}>
          <p>{t('orders.noneWaitingText')}</p>
        </Empty>
      ) : (
        <Empty title={t('orders.none')} />
      )}

      {orders.data && (
        <Pager
          page={page}
          total={orders.data.total}
          limit={orders.data.limit}
          onChange={setPage}
        />
      )}

      {open?.action === 'collect' && (
        <HandOverDialog order={open.order} onClose={closeDialog} />
      )}
      {open?.action === 'cancel' && (
        <CancelDialog order={open.order} onClose={closeDialog} />
      )}
    </>
  )
}
