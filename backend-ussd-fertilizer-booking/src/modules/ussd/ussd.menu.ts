import { ConflictException, Injectable } from '@nestjs/common';
import { money, shortDate } from '../../common/text';
import { env } from '../../config/env';
import type { Executor } from '../../database/database.module';
import type { OrderStatus } from '../../database/schema';
import { OrdersService } from '../orders/orders.service';
import { CatalogRepository } from './catalog.repository';
import { BACK, clip, listPages, MORE } from './ussd.text';
import type { Choice, UssdReply, UssdState, UssdStep } from './ussd.types';

const INVALID = 'Chaguo si sahihi.';

/** Starts with a letter; allows names like Asha, Ng'wandu, J. Mushi. */
const NAME_PATTERN = /^\p{L}[\p{L} .'-]{1,39}$/u;

const STATUS_TEXT: Record<OrderStatus, string> = {
  pending: 'Haijachukuliwa',
  collected: 'Imechukuliwa',
  cancelled: 'Imeghairiwa',
  expired: 'Muda umeisha',
};

const LIST_TITLES: Partial<Record<UssdStep, string>> = {
  location: 'Chagua eneo',
  shop: 'Chagua duka',
  product: 'Chagua mbolea (TZS, mifuko)',
  orders: 'Oda zako',
};

/** Context of one key press. */
export interface Caller {
  phone: string;
  tx: Executor;
}

/**
 * The farmer's menu, in Swahili:
 *
 *   home -> location -> shop -> product -> quantity -> name -> confirm -> done
 *                                  \-> details -/   (when checking prices)
 *   home -> orders -> order -> cancelOrder
 *
 * `answer` handles a key press, `open*` load data and move to a step, and
 * `render` draws the current step. 0 always goes one step back.
 */
@Injectable()
export class UssdMenu {
  constructor(
    private readonly catalog: CatalogRepository,
    private readonly orders: OrdersService,
  ) {}

  newState(): UssdState {
    return { step: 'home', browsing: false, choices: [], page: 0 };
  }

  /** Handles one answer. Updates `state` in place. */
  async answer(
    state: UssdState,
    rawInput: string,
    caller: Caller,
  ): Promise<UssdReply> {
    const input = rawInput.trim();
    if (input === BACK && state.step !== 'home') {
      return this.goBack(state, caller);
    }

    switch (state.step) {
      case 'home':
        return this.answerHome(state, input, caller);
      case 'location':
      case 'shop':
      case 'product':
      case 'orders':
        return this.answerList(state, input, caller);
      case 'details':
        return input === '1'
          ? this.goTo(state, 'quantity')
          : this.render(state, INVALID);
      case 'quantity':
        return this.answerQuantity(state, input);
      case 'name':
        return this.answerName(state, input);
      case 'confirm':
        return this.answerConfirm(state, input, caller);
      case 'order':
        return this.answerOrder(state, input, caller);
      case 'cancelOrder':
        return this.answerCancelOrder(state, input, caller);
    }
  }

  /** Draws the current step, optionally with a one-line notice on top. */
  render(state: UssdState, notice?: string): UssdReply {
    const text = this.screen(state);
    return { text: notice ? `${notice}\n${text}` : text, end: false };
  }

  // ---- screens ------------------------------------------------------------

  private screen(state: UssdState): string {
    const { step, product, quantity = 0 } = state;
    switch (step) {
      case 'home':
        return 'Karibu Mbolea Kiganjani\n1 Agiza mbolea\n2 Angalia bei\n3 Fuatilia oda\n4 Msaada';
      case 'details':
        return `${product!.name}\nBei TZS ${money(product!.priceTzs)}\nIpo mifuko ${product!.quantity}\n${clip(state.shop!.name, 30)}\n1 Agiza\n0 Rudi`;
      case 'quantity':
        return `${product!.name}\nWeka idadi ya mifuko (1-${this.maxBags(state)})\n0 Rudi`;
      case 'name':
        return 'Andika jina lako kamili\n0 Rudi';
      case 'confirm':
        return `${clip(state.farmerName!, 25)}\n${clip(product!.name, 25)} x ${quantity}\nJumla TZS ${money(product!.priceTzs * quantity)}\n${clip(state.shop!.name, 25)}\nChukua ndani ya saa ${env.collectionHours}\n1 Thibitisha\n2 Ghairi\n0 Rudi`;
      case 'cancelOrder':
        return 'Una uhakika unaghairi oda?\n1 Ndiyo\n0 Rudi';
      case 'order':
        // Drawn by openOrder, which has the order; this is the retry prompt.
        return '1 Ghairi oda\n0 Rudi';
      default: {
        const pages = listPages(LIST_TITLES[step]!, state.choices);
        state.page = Math.min(state.page, pages.length - 1);
        return pages[state.page];
      }
    }
  }

  private maxBags(state: UssdState): number {
    return Math.min(env.maxBagsPerOrder, state.product!.quantity);
  }

  // ---- answers ------------------------------------------------------------

  private async answerHome(
    state: UssdState,
    input: string,
    caller: Caller,
  ): Promise<UssdReply> {
    switch (input) {
      case '1':
      case '2':
        state.browsing = input === '2';
        return this.openLocations(state, caller);
      case '3':
        return this.openOrders(state, caller);
      case '4':
        return this.end(
          `Agiza mbolea, kisha ichukue dukani ndani ya saa ${env.collectionHours}. Malipo hufanyika dukani. Oda isiyochukuliwa hufutwa.`,
        );
      default:
        return this.render(state, INVALID);
    }
  }

  private async answerList(
    state: UssdState,
    input: string,
    caller: Caller,
  ): Promise<UssdReply> {
    if (input === MORE) {
      state.page++; // screen() keeps this within the last page
      return this.render(state);
    }
    const choice = /^\d{1,2}$/.test(input)
      ? state.choices[Number(input) - 1]
      : undefined;
    if (!choice) return this.render(state, INVALID);

    switch (state.step) {
      case 'location':
        state.locationId = Number(choice.id);
        return this.openShops(state, caller);
      case 'shop':
        state.shop = { id: choice.id, name: choice.label };
        return this.openProducts(state, caller);
      case 'product':
        return this.selectProduct(state, choice.id, caller);
      default:
        state.orderId = choice.id;
        return this.openOrder(state, caller);
    }
  }

  private answerQuantity(state: UssdState, input: string): UssdReply {
    const quantity = /^\d{1,6}$/.test(input) ? Number(input) : 0;
    if (quantity < 1 || quantity > this.maxBags(state)) {
      return this.render(state, 'Idadi si sahihi.');
    }
    state.quantity = quantity;
    return this.goTo(state, 'name');
  }

  private answerName(state: UssdState, input: string): UssdReply {
    const name = input.replace(/\s+/g, ' ');
    if (!NAME_PATTERN.test(name)) return this.render(state, 'Jina si sahihi.');
    state.farmerName = name;
    return this.goTo(state, 'confirm');
  }

  private async answerConfirm(
    state: UssdState,
    input: string,
    caller: Caller,
  ): Promise<UssdReply> {
    if (input === '2') return this.end('Umeghairi. Hakuna oda iliyowekwa.');
    if (input !== '1') return this.render(state, INVALID);

    const result = await this.orders.place(
      {
        shopId: state.shop!.id,
        productId: state.product!.id,
        productName: state.product!.name,
        unitPriceTzs: state.product!.priceTzs,
        quantity: state.quantity!,
        farmerName: state.farmerName!,
        farmerPhone: caller.phone,
      },
      caller.tx,
    );

    if (!result.ok) {
      return this.end(
        result.reason === 'too_many_orders'
          ? `Una oda ${env.maxOpenOrdersPerPhone} ambazo hujachukua. Zichukue au zighairi kwanza.`
          : 'Samahani, akiba au bei imebadilika. Piga tena uagize upya.',
      );
    }
    const { order } = result;
    return this.end(
      `Oda imepokelewa!\nNamba: ${order.reference}\nLipa dukani TZS ${money(order.totalTzs)}\n${state.shop!.name}\nChukua kabla ya ${shortDate(order.collectBefore)}`,
    );
  }

  private async answerOrder(
    state: UssdState,
    input: string,
    caller: Caller,
  ): Promise<UssdReply> {
    // openOrder draws the details again and hides "1" if no longer pending.
    if (input !== '1') return this.openOrder(state, caller, INVALID);
    const order = await this.orders.findOne(
      { farmerPhone: caller.phone },
      state.orderId!,
      caller.tx,
    );
    return order.status === 'pending'
      ? this.goTo(state, 'cancelOrder')
      : this.openOrder(state, caller, INVALID);
  }

  private async answerCancelOrder(
    state: UssdState,
    input: string,
    caller: Caller,
  ): Promise<UssdReply> {
    if (input !== '1') return this.render(state, INVALID);
    try {
      const order = await this.orders.cancel(
        { farmerPhone: caller.phone },
        state.orderId!,
        caller.tx,
      );
      return this.end(`Oda ${order.reference} imeghairiwa.`);
    } catch (error) {
      // The seller or the expiry job closed the order a moment earlier.
      if (error instanceof ConflictException) {
        return this.openOrder(state, caller);
      }
      throw error;
    }
  }

  // ---- moving between steps -----------------------------------------------

  private goTo(state: UssdState, step: UssdStep): UssdReply {
    state.step = step;
    return this.render(state);
  }

  private async goBack(state: UssdState, caller: Caller): Promise<UssdReply> {
    if (state.page > 0) {
      state.page--;
      return this.render(state);
    }
    switch (state.step) {
      case 'shop':
        return this.openLocations(state, caller);
      case 'product':
        return this.openShops(state, caller);
      case 'details':
        return this.openProducts(state, caller);
      case 'quantity':
        return state.browsing
          ? this.goTo(state, 'details')
          : this.openProducts(state, caller);
      case 'name':
        return this.goTo(state, 'quantity');
      case 'confirm':
        return this.goTo(state, 'name');
      case 'order':
        return this.openOrders(state, caller);
      case 'cancelOrder':
        return this.openOrder(state, caller);
      default:
        return this.goTo(state, 'home');
    }
  }

  private openList(
    state: UssdState,
    step: UssdStep,
    choices: Choice[],
  ): UssdReply {
    state.choices = choices;
    state.page = 0;
    return this.goTo(state, step);
  }

  private async openLocations(
    state: UssdState,
    caller: Caller,
  ): Promise<UssdReply> {
    const rows = await this.catalog.findLocations(caller.tx);
    if (!rows.length) {
      return this.end('Samahani, hakuna mbolea kwa sasa. Jaribu tena baadaye.');
    }
    return this.openList(
      state,
      'location',
      rows.map((row) => ({ id: String(row.id), label: row.name })),
    );
  }

  private async openShops(
    state: UssdState,
    caller: Caller,
  ): Promise<UssdReply> {
    const rows = await this.catalog.findShops(state.locationId!, caller.tx);
    if (!rows.length) return this.end('Samahani, akiba ya eneo hili imeisha.');
    return this.openList(
      state,
      'shop',
      rows.map((row) => ({ id: row.id, label: row.name })),
    );
  }

  private async openProducts(
    state: UssdState,
    caller: Caller,
  ): Promise<UssdReply> {
    const rows = await this.catalog.findProducts(state.shop!.id, caller.tx);
    if (!rows.length) return this.end('Samahani, akiba ya duka hili imeisha.');
    return this.openList(
      state,
      'product',
      rows.map((row) => ({
        id: row.id,
        label: `${row.name} ${money(row.priceTzs)} (${row.quantity})`,
      })),
    );
  }

  private async selectProduct(
    state: UssdState,
    productId: string,
    caller: Caller,
  ): Promise<UssdReply> {
    // Read again: stock and price may have changed since the list was shown.
    const product = await this.catalog.findProduct(productId, caller.tx);
    if (!product) return this.openProducts(state, caller);
    state.product = product;
    state.page = 0;
    return this.goTo(state, state.browsing ? 'details' : 'quantity');
  }

  private async openOrders(
    state: UssdState,
    caller: Caller,
  ): Promise<UssdReply> {
    const { items } = await this.orders.findPage(
      { farmerPhone: caller.phone },
      { page: 1, limit: 5 },
      caller.tx,
    );
    if (!items.length) return this.end('Huna oda yoyote.');
    return this.openList(
      state,
      'orders',
      items.map((order) => ({
        id: order.id,
        label: `${order.reference} ${STATUS_TEXT[order.status]}`,
      })),
    );
  }

  private async openOrder(
    state: UssdState,
    caller: Caller,
    notice?: string,
  ): Promise<UssdReply> {
    const order = await this.orders.findOne(
      { farmerPhone: caller.phone },
      state.orderId!,
      caller.tx,
    );
    state.step = 'order';
    state.page = 0;

    const lines = [
      order.reference,
      `${clip(order.productName, 25)} x ${order.quantity}`,
      `TZS ${money(order.totalTzs)}`,
      clip(order.shop.name, 25),
      STATUS_TEXT[order.status],
    ];
    if (order.status === 'pending') {
      lines.push(`Mwisho ${shortDate(order.collectBefore)}`, '1 Ghairi oda');
    }
    lines.push('0 Rudi');
    if (notice) lines.unshift(notice);
    return { text: lines.join('\n'), end: false };
  }

  private end(text: string): UssdReply {
    return { text, end: true };
  }
}
