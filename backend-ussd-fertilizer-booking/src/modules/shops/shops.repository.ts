import { Inject, Injectable } from '@nestjs/common';
import { and, asc, eq } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database } from '../../database/database.module';
import { locations, Shop, shops } from '../../database/schema';

const shopView = {
  id: shops.id,
  name: shops.name,
  location: { id: locations.id, name: locations.name },
  createdAt: shops.createdAt,
};

/** Every query takes the seller id, so one seller can never reach another's. */
@Injectable()
export class ShopsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(
    data: Pick<Shop, 'sellerId' | 'name' | 'locationId'>,
  ): Promise<string> {
    const [shop] = await this.db
      .insert(shops)
      .values(data)
      .returning({ id: shops.id });
    return shop.id;
  }

  findAll(sellerId: string) {
    return this.db
      .select(shopView)
      .from(shops)
      .innerJoin(locations, eq(shops.locationId, locations.id))
      .where(eq(shops.sellerId, sellerId))
      .orderBy(asc(shops.createdAt));
  }

  async findOne(sellerId: string, shopId: string) {
    const [shop] = await this.db
      .select(shopView)
      .from(shops)
      .innerJoin(locations, eq(shops.locationId, locations.id))
      .where(and(eq(shops.id, shopId), eq(shops.sellerId, sellerId)));
    return shop;
  }

  async update(
    sellerId: string,
    shopId: string,
    data: Partial<Pick<Shop, 'name' | 'locationId'>>,
  ): Promise<void> {
    await this.db
      .update(shops)
      .set(data)
      .where(and(eq(shops.id, shopId), eq(shops.sellerId, sellerId)));
  }
}
