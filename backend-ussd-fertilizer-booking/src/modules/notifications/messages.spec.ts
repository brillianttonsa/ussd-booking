import { buildMessage, MessageData } from './messages';

const order: MessageData = {
  reference: 'MK-7F3K2Q',
  productName: 'UREA 50kg',
  quantity: 2,
  totalTzs: 144000,
  collectBefore: new Date('2026-12-31T05:38:00Z'),
  shopName: 'Asha Agro Ifakara',
  sellerPhone: '+255712000001',
};

describe('buildMessage', () => {
  it('tells the farmer everything needed to collect', () => {
    expect(buildMessage('placed', order)).toBe(
      'Oda MK-7F3K2Q: UREA 50kg x2, TZS 144,000. Chukua Asha Agro Ifakara (0712000001) kabla ya 31/12 08:38. Onyesha SMS hii dukani.',
    );
  });

  it.each(['placed', 'collected', 'cancelled', 'expired'] as const)(
    'fits "%s" in one SMS',
    (type) => expect(buildMessage(type, order).length).toBeLessThanOrEqual(160),
  );
});
