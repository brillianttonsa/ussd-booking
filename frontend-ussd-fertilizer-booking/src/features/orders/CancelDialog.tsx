import type { Order } from '../../api/types'
import { Button } from '../../components/Button'
import { Dialog } from '../../components/Dialog'
import { ErrorText } from '../../components/Notice'
import { useI18n } from '../../i18n'
import { useCloseOrder } from './useOrders'

/** Asks before cancelling, because it cannot be undone. */
export function CancelDialog({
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

  return (
    <Dialog title={t('cancel.title', { reference })} onClose={onClose}>
      <p className="mb-5 first-letter:uppercase">
        {t('cancel.text', { goods, name })}
      </p>
      <ErrorText error={close.error} />
      <div className="mt-5 flex flex-wrap justify-end gap-2">
        <Button look="secondary" onClick={onClose}>
          {t(close.isError ? 'common.close' : 'common.back')}
        </Button>
        {!close.isError && (
          <Button
            look="danger"
            disabled={close.isPending}
            onClick={() =>
              close.mutate(
                { id: order.id, action: 'cancel' },
                { onSuccess: onClose },
              )
            }
          >
            {t('cancel.confirm')}
          </Button>
        )}
      </div>
    </Dialog>
  )
}
