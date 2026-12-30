import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomInt } from 'node:crypto';
import { env } from '../../config/env';
import { DB } from '../../database/database.module';
import type { Database, Executor } from '../../database/database.module';
import type { Order } from '../../database/schema';
import { NotificationsService } from '../notifications/notifications.service';
import { ProductsRepository } from '../products/products.repository';
import type { ListOrdersDto } from './dto/list-orders.dto';
import type { OrderOwner } from './orders.repository';
import { OrdersRepository } from './orders.repository';

export interface PlaceOrder {
  shopId: string;
  productId: string;
  productName: string;
  /** The price the farmer saw; the order is refused if it has changed. */
  unitPriceTzs: number;
  quantity: number;
  farmerName: string;
  farmerPhone: string;
}

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; reason: 'too_many_orders' | 'stock_or_price_changed' };

const EXPIRY_BATCH = 200;
// No 0/O or 1/I/L, so a reference can be read aloud without mistakes.
const REFERENCE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

function newReference(): string {
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += REFERENCE_ALPHABET[randomInt(REFERENCE_ALPHABET.length)];
  }
  return `MK-${code}`;
}

/**
 * Methods accept an optional `executor` so that USSD can run them inside its own
 * transaction. Opening a second connection there could exhaust the pool.
 *
 * Order rules:
 *  - placing an order deducts the bags from stock immediately;
 *  - collecting keeps them deducted;
 *  - cancelling or expiring puts them back;
 *  - the farmer gets an SMS about every change they did not make on screen.
 */
@Injectable()
export class OrdersService {
  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly orders: OrdersRepository,
    private readonly products: ProductsRepository,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Must run inside the caller's transaction (`tx`), so the deduction and the
   * order are saved together or not at all.
   */
  async place(input: PlaceOrder, tx: Executor): Promise<PlaceOrderResult> {
    const open = await this.orders.countOpen(input.farmerPhone, tx);
    if (open >= env.maxOpenOrdersPerPhone) {
      return { ok: false, reason: 'too_many_orders' };
    }

    const reserved = await this.products.reserve(
      tx,
      input.productId,
      input.quantity,
      input.unitPriceTzs,
    );
    if (!reserved) return { ok: false, reason: 'stock_or_price_changed' };

    // A clash between random references is very rare; try a few new ones.
    for (let attempt = 0; attempt < 5; attempt++) {
      const order = await this.orders.create(
        {
          ...input,
          reference: newReference(),
          totalTzs: input.unitPriceTzs * input.quantity,
          collectBefore: new Date(Date.now() + env.collectionHours * 3_600_000),
        },
        tx,
      );
      if (order) {
        await this.notifications.queue('placed', order.id, tx);
        return { ok: true, order };
      }
    }
    throw new Error('Could not generate a unique order reference');
  }

  async findPage(
    owner: OrderOwner,
    query: ListOrdersDto,
    executor: Executor = this.db,
  ) {
    const { page, limit, status, shopId, search } = query;
    const result = await this.orders.findPage(
      owner,
      { status, shopId, search },
      page,
      limit,
      executor,
    );
    return { ...result, page, limit };
  }

  async findOne(
    owner: OrderOwner,
    orderId: string,
    executor: Executor = this.db,
  ) {
    const order = await this.orders.findOne(owner, orderId, executor);
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  /** The farmer came and took the bags. */
  collect(owner: OrderOwner, orderId: string) {
    return this.closeOwned(owner, orderId, 'collected', this.db);
  }

  /** Cancelled by the farmer or the seller; the bags go back to stock. */
  cancel(owner: OrderOwner, orderId: string, executor: Executor = this.db) {
    return this.closeOwned(owner, orderId, 'cancelled', executor);
  }

  /** Expires uncollected orders. Returns how many were expired. */
  async expireOverdue(): Promise<number> {
    let expired = 0;
    for (;;) {
      const ids = await this.orders.findOverdueIds(new Date(), EXPIRY_BATCH);
      for (const id of ids) {
        if (await this.close(id, 'expired', this.db, true)) expired++;
      }
      if (ids.length < EXPIRY_BATCH) return expired;
    }
  }

  private async closeOwned(
    owner: OrderOwner,
    orderId: string,
    status: 'collected' | 'cancelled',
    executor: Executor,
  ) {
    await this.findOne(owner, orderId, executor); // 404 unless it belongs to the caller
    // A farmer who cancels already sees the answer on the USSD screen.
    const notify = 'sellerId' in owner;
    if (!(await this.close(orderId, status, executor, notify))) {
      const { status: current } = await this.findOne(owner, orderId, executor);
      throw new ConflictException(`Order is already ${current}`);
    }
    return this.findOne(owner, orderId, executor);
  }

  private close(
    orderId: string,
    status: 'collected' | 'cancelled' | 'expired',
    executor: Executor,
    notify: boolean,
  ): Promise<boolean> {
    return executor.transaction(async (tx) => {
      const order = await this.orders.close(orderId, status, tx);
      if (!order) return false;
      if (status !== 'collected') {
        await this.products.addStock(order.productId, order.quantity, tx);
      }
      if (notify) await this.notifications.queue(status, order.id, tx);
      return true;
    });
  }
}
