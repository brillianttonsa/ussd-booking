import { Inject, Injectable } from '@nestjs/common';
import { and, asc, desc, eq, gte, lte, sql } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database } from '../../database/database.module';
import { orders, products, shops } from '../../database/schema';

/** Start of the first day of a period of `days` days that ends today. */
const periodStart = (days: number) =>
  sql`(date_trunc('day', now() at time zone 'Africa/Dar_es_Salaam') - make_interval(days => ${days - 1})) at time zone 'Africa/Dar_es_Salaam'`;

const TOP_PRODUCTS = 5;
const LOW_STOCK_ROWS = 5;

/** Read-only figures for the dashboard. Days follow Tanzanian time. */
@Injectable()
export class ReportsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /**
   * Totals for the period. `placed` counts by order date; `collected` and
   * `missed` count by the date the order was closed.
   */
  async totals(sellerId: string, days: number) {
    const start = periodStart(days);
    const collected = sql`${orders.status} = 'collected' and ${orders.updatedAt} >= ${start}`;
    const missed = sql`${orders.status} in ('cancelled', 'expired') and ${orders.updatedAt} >= ${start}`;
    const [row] = await this.db
      .select({
        waiting:
          sql<number>`count(*) filter (where ${orders.status} = 'pending')`.mapWith(
            Number,
          ),
        waitingTzs:
          sql<number>`coalesce(sum(${orders.totalTzs}) filter (where ${orders.status} = 'pending'), 0)`.mapWith(
            Number,
          ),
        placed:
          sql<number>`count(*) filter (where ${orders.createdAt} >= ${start})`.mapWith(
            Number,
          ),
        collected: sql<number>`count(*) filter (where ${collected})`.mapWith(
          Number,
        ),
        collectedTzs:
          sql<number>`coalesce(sum(${orders.totalTzs}) filter (where ${collected}), 0)`.mapWith(
            Number,
          ),
        missed: sql<number>`count(*) filter (where ${missed})`.mapWith(Number),
      })
      .from(orders)
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .where(eq(shops.sellerId, sellerId));
    return row;
  }

  /** One row per day, including days without orders. */
  async daily(sellerId: string, days: number) {
    const result = await this.db.execute<{
      date: string;
      placed: number;
      collectedTzs: number;
    }>(sql`
      with mine as (
        select ${orders.status} as status, ${orders.totalTzs} as total_tzs,
          (${orders.createdAt} at time zone 'Africa/Dar_es_Salaam')::date as placed_on,
          (${orders.updatedAt} at time zone 'Africa/Dar_es_Salaam')::date as closed_on
        from ${orders} inner join ${shops} on ${orders.shopId} = ${shops.id}
        where ${shops.sellerId} = ${sellerId}
          and ${orders.updatedAt} >= ${periodStart(days)}
      ),
      days as (
        select ((now() at time zone 'Africa/Dar_es_Salaam')::date - n) as day
        from generate_series(0, ${days - 1}::int) as n
      )
      select to_char(day, 'YYYY-MM-DD') as "date",
        (select count(*)::int from mine where placed_on = day) as "placed",
        (select coalesce(sum(total_tzs), 0)::float8 from mine
          where status = 'collected' and closed_on = day) as "collectedTzs"
      from days order by day`);
    return result.rows;
  }

  /** Best sellers by collected bags. */
  topProducts(sellerId: string, days: number) {
    const bags = sql<number>`sum(${orders.quantity})`.mapWith(Number);
    return this.db
      .select({
        name: orders.productName,
        bags,
        totalTzs: sql<number>`sum(${orders.totalTzs})`.mapWith(Number),
      })
      .from(orders)
      .innerJoin(shops, eq(orders.shopId, shops.id))
      .where(
        and(
          eq(shops.sellerId, sellerId),
          eq(orders.status, 'collected'),
          gte(orders.updatedAt, periodStart(days)),
        ),
      )
      .groupBy(orders.productName)
      .orderBy(desc(bags), asc(orders.productName))
      .limit(TOP_PRODUCTS);
  }

  /** Products that are sold out or nearly so. */
  lowStock(sellerId: string, atMost: number) {
    return this.db
      .select({
        productId: products.id,
        name: products.name,
        quantity: products.quantity,
        shop: { id: shops.id, name: shops.name },
      })
      .from(products)
      .innerJoin(shops, eq(products.shopId, shops.id))
      .where(and(eq(shops.sellerId, sellerId), lte(products.quantity, atMost)))
      .orderBy(asc(products.quantity), asc(products.name))
      .limit(LOW_STOCK_ROWS);
  }
}
