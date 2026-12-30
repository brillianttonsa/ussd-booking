import type { OrderStatus } from '../../api/types'
import type { Tone } from '../../components/Badge'
import { Badge } from '../../components/Badge'
import { useI18n } from '../../i18n'

const TONES: Record<OrderStatus, Tone> = {
  pending: 'warn',
  collected: 'good',
  cancelled: 'alert',
  expired: 'quiet',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useI18n()
  return <Badge tone={TONES[status]}>{t(`status.${status}`)}</Badge>
}
