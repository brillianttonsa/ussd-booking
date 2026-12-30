import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq, gte, sql } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database, Executor } from '../../database/database.module';
import { Product, products } from '../../database/schema';

type ProductData = Pick<Product, 'name' | 'quantity' | 'priceTzs'>;

@Injectable()
export class ProductsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(shopId: string, data: ProductData): Promise<Product> {
    const [product] = await this.db
      .insert(products)
      .values({ ...data, shopId })
      .returning();
    return product;
  }

  findAll(shopId: string): Promise<Product[]> {
    return this.db
      .select()
      .from(products)
      .where(eq(products.shopId, shopId))
      .orderBy(asc(products.name));
  }

  async update(
    shopId: string,
    productId: string,
    data: Partial<ProductData>,
  ): Promise<Product | undefined> {
    const [product] = await this.db
      .update(products)
      .set(data)
      .where(and(eq(products.id, productId), eq(products.shopId, shopId)))
      .returning();
    return product;
  }

  /**
   * Takes bags out of stock for an order. The check and the deduction are one
   * SQL statement, so two farmers can never both get the last bag.
   * Returns false when stock is too low or the price is no longer the expected.
   */
  async reserve(
    executor: Executor,
    productId: string,
    quantity: number,
    expectedPriceTzs: number,
  ): Promise<boolean> {
    const rows = await executor
      .update(products)
      .set({ quantity: sql`${products.quantity} - ${quantity}` })
      .where(
        and(
          eq(products.id, productId),
          gte(products.quantity, quantity),
          eq(products.priceTzs, expectedPriceTzs),
        ),
      )
      .returning({ id: products.id });
    return rows.length > 0;
  }

  /** Adds bags: a delivery to the shop, or bags returned by a closed order. */
  async addStock(
    productId: string,
    quantity: number,
    executor: Executor = this.db,
  ): Promise<Product | undefined> {
    const [product] = await executor
      .update(products)
      .set({ quantity: sql`${products.quantity} + ${quantity}` })
      .where(eq(products.id, productId))
      .returning();
    return product;
  }

  async belongsToShop(shopId: string, productId: string): Promise<boolean> {
    const rows = await this.db
      .select({ id: products.id })
      .from(products)
      .where(and(eq(products.id, productId), eq(products.shopId, shopId)));
    return rows.length > 0;
  }
}
