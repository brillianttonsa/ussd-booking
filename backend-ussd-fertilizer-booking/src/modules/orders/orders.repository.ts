import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  count,
  desc,
  eq,
  ilike,
  inArray,
  lte,
  or,
  SQL,
} from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database, Executor } from '../../database/database.module';
import { Order, orders, OrderStatus, shops } from '../../database/schema';

export type NewOrder = typeof orders.$inferInsert;

/** Who is asking. Limits which orders a query can read or change. */
export type OrderOwner = { sellerId: string } | { farmerPhone: string };

const orderView = {
  id: orders.id,
  reference: orders.reference,
  status: orders.status,
  farmerName: orders.farmerName,
  farmerPhone: orders.farmerPhone,
  shop: { id: shops.id, name: shops.name },
  productId: orders.productId,
  productName: orders.productName,
  quantity: orders.quantity,
  unitPriceTzs: orders.unitPriceTzs,
  totalTzs: orders.totalTzs,
  collectBefore: orders.collectBefore,
  createdAt: orders.createdAt,
  updatedAt: orders.updatedAt,
};

@Injectable()
export class OrdersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Returns undefined when the reference is already taken. */
  async create(data: NewOrder, executor: Executor): Promise<Order | undefined> {
    const [order] = await executor
      .insert(orders)
      .values(data)
      .onConflictDoNothing({ target: orders.reference })
      .returning();
    return order;
  }

  async countOpen(farmerPhone: string, executor: Executor): Promise<number> {
    const [row] = await executor
      .select({ value: count() })
      .from(orders)
      .where(
        and(eq(orders.farmerPhone, farmerPhone), eq(orders.status, 'pending')),
      );
    return row.value;
  }

  async findPage(
    owner: OrderOwner,
    filter: { status?: OrderStatus; shopId?: string; search?: string },
    page: number,
    limit: number,
    executor: Executor = this.db,
  ) {
    const where = and(
      this.ownedBy(owner),
      filter.status && eq(orders.status, filter.status),
      filter.shopId ? eq(orders.shopId, filter.shopId) : undefined,
      filter.search ? this.matches(filter.search) : undefined,
    );
    const items = await executor
      .select(orderView)
      .from(orders)
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .where(where)
      .orderBy(desc(orders.createdAt), desc(orders.id))
      .limit(limit)
      .offset((page - 1) * limit);
    const [{ value: total }] = await executor
      .select({ value: count() })
      .from(orders)
      .where(where);
    return { items, total };
  }

  async findOne(
    owner: OrderOwner,
    orderId: string,
    executor: Executor = this.db,
  ) {
    const [order] = await executor
      .select(orderView)
      .from(orders)
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .where(and(eq(orders.id, orderId), this.ownedBy(owner)));
    return order;
  }

  /** Ids of open orders whose collection time has passed. */
  async findOverdueIds(now: Date, limit: number): Promise<string[]> {
    const rows = await this.db
      .select({ id: orders.id })
      .from(orders)
      .where(and(eq(orders.status, 'pending'), lte(orders.collectBefore, now)))
      .limit(limit);
    return rows.map((row) => row.id);
  }

  /**
   * Moves a pending order to its final status. The status check is part of the
   * UPDATE, so when two requests race only one succeeds and stock can never be
   * returned twice. Returns undefined if the order was no longer pending.
   */
  async close(
    orderId: string,
    status: Exclude<OrderStatus, 'pending'>,
    executor: Executor,
  ): Promise<Order | undefined> {
    const [order] = await executor
      .update(orders)
      .set({ status })
      .where(and(eq(orders.id, orderId), eq(orders.status, 'pending')))
      .returning();
    return order;
  }

  private matches(search: string) {
    // Typed % and _ are ordinary characters here, not SQL wildcards.
    const contains = (text: string) => `%${text.replace(/[\\%_]/g, '\\$&')}%`;
    return or(
      ilike(orders.reference, contains(search)),
      ilike(orders.farmerName, contains(search)),
      // Phones are stored as +255754..., but people type 0754...
      ilike(orders.farmerPhone, contains(search.replace(/^0(?=\d)/, ''))),
    );
  }

  private ownedBy(owner: OrderOwner): SQL {
    if ('farmerPhone' in owner) {
      return eq(orders.farmerPhone, owner.farmerPhone);
    }
    return inArray(
      orders.shopId,
      this.db
        .select({ id: shops.id })
        .from(shops)
        .where(eq(shops.sellerId, owner.sellerId)),
    );
  }
}
