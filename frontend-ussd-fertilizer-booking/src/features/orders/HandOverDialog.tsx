import type { Order } from '../../api/types'
import { Button, ButtonLink } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { ErrorText } from '../../components/Notice'
import { useI18n } from '../../i18n'
import { money, phone } from '../../lib/format'
import { useCloseOrder } from './useOrders'

/**
 * Guides the seller when the farmer comes to collect: check the code and the
 * name, take the money, give the bags. Then offers the receipt.
 */
export function HandOverDialog({
  order,
  onClose,
}: {
  order: Order
  onClose: () => void
}) {
  const { t, bags } = useI18n()
  const close = useCloseOrder()
  const { reference, farmerName: name } = order
  const goods = t('orders.of', {
    bags: bags(order.quantity),
    product: order.productName,
  })

  if (close.isSuccess) {
    return (
      <Dialog title={t('handover.done')} onClose={onClose}>
        <p>{t('handover.doneText', { name, goods })}</p>
        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <Button look="secondary" onClick={onClose}>
            {t('common.close')}
          </Button>
          <ButtonLink to={`/orders/${order.id}/receipt`}>
            {t('handover.print')}
          </ButtonLink>
        </div>
      </Dialog>
    )
  }

  const steps = [
    // A non-breaking hyphen keeps the code on one line.
    t('handover.step1', { reference: reference.replace('-', '\u2011') }),
    t('handover.step2', { name, phone: phone(order.farmerPhone) }),
    t('handover.step3', { total: money(order.totalTzs) }),
    t('handover.step4', { goods }),
  ]

  return (
    <Dialog title={t('handover.title', { reference })} onClose={onClose}>
      <ol className="mb-5 list-decimal space-y-2 pl-5 marker:font-bold">
        {steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <ErrorText error={close.error} />
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button look="secondary" onClick={onClose}>
          {t(close.isError ? 'common.close' : 'common.back')}
        </Button>
        {!close.isError && (
          <Button
            disabled={close.isPending}
            onClick={() => close.mutate({ id: order.id, action: 'collect' })}
          >
            {t('handover.confirm')}
          </Button>
        )}
      </div>
    </Dialog>
  )
}
