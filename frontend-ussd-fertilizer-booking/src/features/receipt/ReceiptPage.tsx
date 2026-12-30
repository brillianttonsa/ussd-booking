import { useRef, useState } from 'react'
import { useParams } from 'react-router'
import type { Seller } from '../../api/types'
import { Button, ButtonLink } from '../../components/Button'
import { Icon } from '../../components/Icon'
import { Empty, LoadError, Loading } from '../../components/Notice'
import { Preferences } from '../../components/Preferences'
import { Segments } from '../../components/Segments'
import { useI18n } from '../../i18n'
import { useOrder } from '../orders/useOrders'
import { useShops } from '../stock/useStock'
import type { Paper } from './Receipt'
import { Receipt } from './Receipt'

const PX_PER_MM = 96 / 25.4

/** Preview of the receipt with the print button. Can be printed again later. */
export function ReceiptPage({ seller }: { seller: Seller }) {
  const { orderId = '' } = useParams()
  const { t } = useI18n()
  const order = useOrder(orderId)
  const shops = useShops()
  const [paper, setPaper] = useState<Paper>('a4')
  const receipt = useRef<HTMLDivElement>(null)

  /** Tells the browser the paper size, then opens its print window. */
  function print() {
    let size = 'A4'
    let margin = '16mm'
    if (paper === 'roll') {
      // A roll has no fixed length: cut the page right after the receipt.
      const height = receipt.current!.offsetHeight / PX_PER_MM
      size = `80mm ${Math.ceil(height) + 2}mm`
      margin = '0'
    }
    const style = document.createElement('style')
    style.textContent = `@page { size: ${size}; margin: ${margin}; }`
    document.head.append(style)
    window.print()
    style.remove()
  }

  if (order.isPending || shops.isPending) return <Loading />
  const error = order.error ?? shops.error
  if (error) {
    const retry = () => Promise.all([order.refetch(), shops.refetch()])
    return (
      <div className="mx-auto max-w-lg p-4">
        <LoadError error={error} onRetry={retry} />
      </div>
    )
  }
  const shop = shops.data!.find(({ id }) => id === order.data!.shop.id)

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 print:max-w-none print:p-0">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <ButtonLink look="secondary" to="/orders">
          {t('common.back')}
        </ButtonLink>
        <div className="flex flex-wrap items-center gap-3">
          <Preferences />
          <Segments
            label={t('receipt.paper')}
            value={paper}
            onChange={setPaper}
            options={[
              { value: 'a4', text: t('receipt.a4') },
              { value: 'roll', text: t('receipt.roll') },
            ]}
          />
          <Button
            onClick={print}
            disabled={order.data!.status !== 'collected'}
          >
            <Icon name="print" />
            {t('receipt.print')}
          </Button>
        </div>
      </div>
      {order.data!.status === 'collected' ? (
        <Receipt
          ref={receipt}
          order={order.data!}
          location={shop?.location.name ?? ''}
          seller={seller}
          paper={paper}
        />
      ) : (
        <Empty title={t('receipt.notCollected')} />
      )}
    </div>
  )
}
