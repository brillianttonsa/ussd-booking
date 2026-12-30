import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { reportsApi } from '../../api/endpoints'
import type { Period, Seller, Summary } from '../../api/types'
import { ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { Icon } from '../../components/Icon'
import { LoadError, Loading } from '../../components/Notice'
import { Segments } from '../../components/Segments'
import { useI18n } from '../../i18n'
import { money } from '../../lib/format'
import { REFRESH_MS, useOrders } from '../orders/useOrders'
import { useShops } from '../stock/useStock'
import { DailyChart } from './DailyChart'
import { Metric } from './Metric'

const PERIODS: Period[] = [7, 30, 90]

/** First page after sign-in: what needs attention, and how sales are going. */
export function OverviewPage({ seller }: { seller: Seller }) {
  const { t } = useI18n()
  const [days, setDays] = useState<Period>(7)
  const summary = useQuery({
    queryKey: ['summary', days],
    queryFn: () => reportsApi.summary(days),
    placeholderData: keepPreviousData,
    refetchInterval: REFRESH_MS,
  })

  if (summary.isPending) return <Loading />
  if (summary.isError) {
    return <LoadError error={summary.error} onRetry={() => summary.refetch()} />
  }
  const { totals, topProducts, lowStock } = summary.data
  const closed = totals.collected + totals.missed

  return (
    <div className="space-y-5">
      <Hero name={seller.name} waiting={totals.waiting} />

      <Segments
        label={t('overview.period')}
        value={days}
        onChange={setDays}
        options={PERIODS.map((value) => ({
          value,
          text: t('overview.days', { count: value }),
        }))}
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <Metric
          icon="orders"
          label={t('overview.metricWaiting')}
          value={String(totals.waiting)}
          note={t('overview.metricWaitingNote', {
            value: money(totals.waitingTzs),
          })}
        />
        <Metric
          icon="coins"
          label={t('overview.metricSales')}
          value={money(totals.collectedTzs)}
          note={t('overview.metricSalesNote', { count: totals.collected })}
        />
        <Metric
          icon="chart"
          label={t('overview.metricPlaced')}
          value={String(totals.placed)}
          note={t('overview.metricPlacedNote', { count: days })}
        />
        <Metric
          icon="check"
          label={t('overview.metricRate')}
          value={
            closed ? `${Math.round((totals.collected / closed) * 100)}%` : '–'
          }
          note={t('overview.metricRateNote', { count: totals.missed })}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <ChartCard daily={summary.data.daily} />
        <TopProducts products={topProducts} days={days} />
        <WaitingOrders />
        <LowStock products={lowStock} />
      </div>
    </div>
  )
}

function Hero({ name, waiting }: { name: string; waiting: number }) {
  const { t } = useI18n()
  const shops = useShops()
  const isNew = shops.data?.length === 0
  const text = isNew
    ? t('overview.setupText')
    : waiting === 0
      ? t('overview.nothingWaiting')
      : waiting === 1
        ? t('overview.waitingOne')
        : t('overview.waiting', { count: waiting })

  return (
    <section className="flex items-center justify-between gap-6 overflow-hidden rounded-2xl bg-hero p-6 lg:p-8">
      <div className="min-w-0">
        <h1 className="text-3xl leading-tight font-extrabold break-words lg:text-4xl">
          {t('overview.greeting', { name })}
        </h1>
        <p className="mt-2 text-lg">{text}</p>
        <ButtonLink to={isNew ? '/stock' : '/orders'} className="mt-5">
          {t(isNew ? 'overview.setup' : 'overview.findOrder')}
        </ButtonLink>
      </div>
      <span className="hidden rotate-[-12deg] text-chart sm:block">
        <Icon name="leaf" size={110} />
      </span>
    </section>
  )
}

/** Sales and orders have different units, so they are shown one at a time. */
function ChartCard({ daily }: { daily: Summary['daily'] }) {
  const { t } = useI18n()
  const [view, setView] = useState<'sales' | 'orders'>('sales')
  const isSales = view === 'sales'
  const title = t(isSales ? 'overview.chartSales' : 'overview.chartOrders')

  return (
    <Card
      title={title}
      action={
        <Segments
          label={title}
          value={view}
          onChange={setView}
          options={[
            { value: 'sales', text: t('overview.showSales') },
            { value: 'orders', text: t('overview.showOrders') },
          ]}
        />
      }
    >
      <DailyChart
        title={title}
        data={daily.map(({ date, collectedTzs, placed }) => ({
          date,
          value: isSales ? collectedTzs : placed,
        }))}
        format={isSales ? money : String}
      />
    </Card>
  )
}

function TopProducts({
  products,
  days,
}: {
  products: Summary['topProducts']
  days: number
}) {
  const { t, bags } = useI18n()
  const most = products[0]?.bags ?? 1
  return (
    <Card
      title={t('overview.top')}
      note={t('overview.topNote', { count: days })}
    >
      {products.length === 0 ? (
        <p className="text-muted">{t('overview.chartEmpty')}</p>
      ) : (
        <ul className="space-y-4">
          {products.map((product) => (
            <li key={product.name}>
              <p className="flex justify-between gap-3">
                <span className="min-w-0 font-semibold break-words">
                  {product.name}
                </span>
                <span className="whitespace-nowrap">{bags(product.bags)}</span>
              </p>
              <div
                className="mt-1.5 h-3 rounded-r bg-chart"
                style={{ width: `${(product.bags / most) * 100}%` }}
              />
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

const LINK = 'py-1 font-semibold underline underline-offset-4'

function WaitingOrders() {
  const { t, bags, timeLeft } = useI18n()
  const orders = useOrders({ status: 'pending', search: '', page: 1, limit: 100 })
  // The orders that expire first, first.
  const next = (orders.data?.items ?? [])
    .toSorted((a, b) => a.collectBefore.localeCompare(b.collectBefore))
    .slice(0, 5)

  return (
    <Card
      title={t('overview.recent')}
      action={
        <Link to="/orders" className={LINK}>
          {t('overview.viewAll')}
        </Link>
      }
    >
      {next.length === 0 ? (
        <p className="text-muted">{t('orders.noneWaiting')}</p>
      ) : (
        <ul className="-my-3 divide-y divide-line">
          {next.map((order) => (
            <li key={order.id}>
              <Link
                to={`/orders?search=${order.reference}`}
                className="flex flex-wrap items-center justify-between gap-x-4 py-3 hover:underline"
              >
                <span className="min-w-0">
                  <strong className="mr-2">{order.reference}</strong>
                  {order.farmerName}
                  <span className="block text-sm text-muted">
                    {t('orders.of', {
                      bags: bags(order.quantity),
                      product: order.productName,
                    })}
                  </span>
                </span>
                <span className="text-sm font-semibold">
                  {timeLeft(order.collectBefore)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function LowStock({ products }: { products: Summary['lowStock'] }) {
  const { t, bags } = useI18n()
  return (
    <Card
      title={t('overview.lowStock')}
      action={
        <Link to="/stock" className={LINK}>
          {t('overview.manage')}
        </Link>
      }
    >
      {products.length === 0 ? (
        <p className="text-muted">{t('overview.lowStockNone')}</p>
      ) : (
        <ul className="-my-3 divide-y divide-line">
          {products.map((product) => (
            <li
              key={product.productId}
              className="flex items-center justify-between gap-4 py-3"
            >
              <span className="min-w-0">
                <strong className="block break-words">{product.name}</strong>
                <span className="text-sm text-muted">{product.shop.name}</span>
              </span>
              <span
                className={`font-bold whitespace-nowrap ${product.quantity ? 'text-warn' : 'text-alert'}`}
              >
                {bags(product.quantity)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
