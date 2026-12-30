/** Every screen of the USSD menu. */
export type UssdStep =
  | 'home'
  | 'location'
  | 'shop'
  | 'product'
  | 'details'
  | 'quantity'
  | 'name'
  | 'confirm'
  | 'orders'
  | 'order'
  | 'cancelOrder';

/** One numbered line of a list screen. */
export interface Choice {
  id: string;
  label: string;
}

/** What we remember between two key presses of the same call. */
export interface UssdState {
  step: UssdStep;
  /** Choosing "check prices" shows product details before ordering. */
  browsing: boolean;
  /**
   * The list exactly as the farmer saw it. Answers are matched against this
   * copy, so "2" means what was on screen even if the shop changed its stock.
   */
  choices: Choice[];
  page: number;
  locationId?: number;
  shop?: { id: string; name: string };
  product?: { id: string; name: string; priceTzs: number; quantity: number };
  quantity?: number;
  farmerName?: string;
  orderId?: string;
}

export interface UssdReply {
  text: string;
  /** true closes the call. */
  end: boolean;
}
