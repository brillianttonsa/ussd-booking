import { Inject, Injectable } from '@nestjs/common';
import { and, asc, count, desc, eq, inArray, lte, sql } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database, Executor } from '../../database/database.module';
import {
  Notification,
  notifications,
  orders,
  sellers,
  shops,
} from '../../database/schema';

@Injectable()
export class NotificationsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** The order details that appear in an SMS. */
  async findMessageData(orderId: string, executor: Executor) {
    const [row] = await executor
      .select({
        farmerPhone: orders.farmerPhone,
        reference: orders.reference,
        productName: orders.productName,
        quantity: orders.quantity,
        totalTzs: orders.totalTzs,
        collectBefore: orders.collectBefore,
        shopName: shops.name,
        sellerPhone: sellers.phone,
      })
      .from(orders)
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .innerJoin(sellers, eq(shops.sellerId, sellers.id))
      .where(eq(orders.id, orderId));
    return row;
  }

  async create(
    data: Pick<Notification, 'orderId' | 'type' | 'phone' | 'body'>,
    executor: Executor,
  ) {
    await executor.insert(notifications).values(data);
  }

  /**
   * Takes messages that are due and postpones their next attempt, in one
   * statement. SKIP LOCKED lets several servers share the work without sending
   * the same message twice. The wait doubles: 1, 2, 4, 8 minutes.
   */
  claimDue(limit: number): Promise<Notification[]> {
    const due = this.db
      .select({ id: notifications.id })
      .from(notifications)
      .where(
        and(
          eq(notifications.status, 'queued'),
          lte(notifications.nextAttemptAt, sql`now()`),
        ),
      )
      .orderBy(asc(notifications.nextAttemptAt))
      .limit(limit)
      .for('update', { skipLocked: true });
    return this.db
      .update(notifications)
      .set({
        attempts: sql`${notifications.attempts} + 1`,
        nextAttemptAt: sql`now() + interval '1 minute' * power(2, ${notifications.attempts})`,
      })
      .where(inArray(notifications.id, due))
      .returning();
  }

  async update(
    id: string,
    data: Partial<
      Pick<Notification, 'status' | 'providerId' | 'lastError' | 'sentAt'>
    >,
  ) {
    await this.db
      .update(notifications)
      .set(data)
      .where(eq(notifications.id, id));
  }

  async findPage(sellerId: string, page: number, limit: number) {
    const mine = eq(shops.sellerId, sellerId);
    const items = await this.db
      .select({
        id: notifications.id,
        type: notifications.type,
        status: notifications.status,
        phone: notifications.phone,
        body: notifications.body,
        createdAt: notifications.createdAt,
        sentAt: notifications.sentAt,
        order: {
          id: orders.id,
          reference: orders.reference,
          farmerName: orders.farmerName,
        },
      })
      .from(notifications)
      .innerJoin(orders, eq(notifications.orderId, orders.id))
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .where(mine)
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(limit)
      .offset((page - 1) * limit);
    const [{ value: total }] = await this.db
      .select({ value: count() })
      .from(notifications)
      .innerJoin(orders, eq(notifications.orderId, orders.id))
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .where(mine);
    return { items, total };
  }
}
