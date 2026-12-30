import type { TextKey } from '../../i18n/en'

/**
 * The example shown on the "How USSD works" page. Nothing here is real: the
 * shop, prices and code are samples and no request is sent. The screens copy
 * the backend's menu (src/modules/ussd), so update them together.
 */
export interface Step {
  title: TextKey
  text: TextKey
  /** What the farmer's phone shows, in Swahili. */
  screen: string
  /** ussd = menu on screen, sms = a received message. */
  kind: 'ussd' | 'sms'
  /** The key that leads to the next step; "call" is the green key. */
  key?: string
  /** What the farmer types, when it is more than one key. */
  typed?: string
}

export const STEPS: Step[] = [
  {
    title: 'ussd.dialTitle',
    text: 'ussd.dialText',
    kind: 'ussd',
    screen: '*000#',
    key: 'call',
  },
  {
    title: 'ussd.homeTitle',
    text: 'ussd.homeText',
    kind: 'ussd',
    screen:
      'Karibu Mbolea Kiganjani\n1 Agiza mbolea\n2 Angalia bei\n3 Fuatilia oda\n4 Msaada',
    key: '1',
  },
  {
    title: 'ussd.locationTitle',
    text: 'ussd.locationText',
    kind: 'ussd',
    screen: 'Chagua eneo\n1 Ifakara\n2 Mvomero\n0 Rudi',
    key: '1',
  },
  {
    title: 'ussd.shopTitle',
    text: 'ussd.shopText',
    kind: 'ussd',
    screen: 'Chagua duka\n1 Asha Agro Ifakara\n0 Rudi',
    key: '1',
  },
  {
    title: 'ussd.productTitle',
    text: 'ussd.productText',
    kind: 'ussd',
    screen:
      'Chagua mbolea (TZS, mifuko)\n1 DAP 50kg 95,000 (15)\n2 NPK 25kg 48,000 (30)\n3 UREA 50kg 72,000 (20)\n0 Rudi',
    key: '3',
  },
  {
    title: 'ussd.quantityTitle',
    text: 'ussd.quantityText',
    kind: 'ussd',
    screen: 'UREA 50kg\nWeka idadi ya mifuko (1-20)\n0 Rudi',
    key: '2',
  },
  {
    title: 'ussd.nameTitle',
    text: 'ussd.nameText',
    kind: 'ussd',
    screen: 'Andika jina lako kamili\n0 Rudi',
    key: 'call',
    typed: 'Juma Mkulima',
  },
  {
    title: 'ussd.confirmTitle',
    text: 'ussd.confirmText',
    kind: 'ussd',
    screen:
      'Juma Mkulima\nUREA 50kg x 2\nJumla TZS 144,000\nAsha Agro Ifakara\nChukua ndani ya saa 24\n1 Thibitisha\n2 Ghairi\n0 Rudi',
    key: '1',
  },
  {
    title: 'ussd.doneTitle',
    text: 'ussd.doneText',
    kind: 'ussd',
    screen:
      'Oda imepokelewa!\nNamba: MK-7F3K2Q\nLipa dukani TZS 144,000\nAsha Agro Ifakara\nChukua kabla ya 31/12 08:38',
  },
  {
    title: 'ussd.smsTitle',
    text: 'ussd.smsText',
    kind: 'sms',
    screen:
      'Oda MK-7F3K2Q: UREA 50kg x2, TZS 144,000. Chukua Asha Agro Ifakara (0712000001) kabla ya 31/12 08:38. Onyesha SMS hii dukani.',
  },
  {
    title: 'ussd.collectTitle',
    text: 'ussd.collectText',
    kind: 'sms',
    screen:
      'Asante! Umechukua oda MK-7F3K2Q: UREA 50kg x2. Umelipa TZS 144,000 kwa Asha Agro Ifakara. Omba risiti yako dukani.',
  },
]
