import { money, shortDate } from '../../common/text';
import type { NotificationType } from '../../database/schema';

export interface MessageData {
  reference: string;
  productName: string;
  quantity: number;
  totalTzs: number;
  collectBefore: Date;
  shopName: string;
  /** +255712000001 */
  sellerPhone: string;
}

/**
 * The SMS texts, in Swahili like the USSD menu. Keep them plain (no accents or
 * emoji) and short: beyond 160 characters an SMS is charged as two.
 */
export function buildMessage(type: NotificationType, order: MessageData) {
  const { reference, shopName } = order;
  const goods = `${order.productName} x${order.quantity}`;
  const phone = order.sellerPhone.replace('+255', '0');
  switch (type) {
    case 'placed':
      return `Oda ${reference}: ${goods}, TZS ${money(order.totalTzs)}. Chukua ${shopName} (${phone}) kabla ya ${shortDate(order.collectBefore)}. Onyesha SMS hii dukani.`;
    case 'collected':
      return `Asante! Umechukua oda ${reference}: ${goods}. Umelipa TZS ${money(order.totalTzs)} kwa ${shopName}. Omba risiti yako dukani.`;
    case 'cancelled':
      return `Samahani, duka la ${shopName} limeghairi oda ${reference} (${goods}). Kwa maelezo piga ${phone}.`;
    case 'expired':
      return `Oda ${reference} (${goods}) imefutwa kwa sababu haikuchukuliwa kwa wakati. Piga tena kuagiza upya.`;
  }
}
