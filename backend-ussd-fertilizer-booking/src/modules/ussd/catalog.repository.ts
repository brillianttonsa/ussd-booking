import { Injectable } from '@nestjs/common';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { Executor } from '../../database/database.module';
import { locations, products, sellers, shops } from '../../database/schema';

/** Only stock of active sellers is ever shown to farmers. */
const available = and(eq(sellers.active, true), gt(products.quantity, 0));

// Must stay below 98, the number reserved for "more".
const MAX_CHOICES = 90;

/**
 * What farmers can see: places, shops and products that have stock.
 * Queries run in the transaction (`tx`) of the current USSD request.
 */
@Injectable()
export class CatalogRepository {
  findLocations(tx: Executor) {
    return tx
      .selectDistinct({ id: locations.id, name: locations.name })
      .from(locations)
      .innerJoin(shops, eq(shops.locationId, locations.id))
      .innerJoin(sellers, eq(shops.sellerId, sellers.id))
      .innerJoin(products, eq(products.shopId, shops.id))
      .where(available)
      .orderBy(asc(locations.name))
      .limit(MAX_CHOICES);
  }

  findShops(locationId: number, tx: Executor) {
    return tx
      .selectDistinct({ id: shops.id, name: shops.name })
      .from(shops)
      .innerJoin(sellers, eq(shops.sellerId, sellers.id))
      .innerJoin(products, eq(products.shopId, shops.id))
      .where(and(available, eq(shops.locationId, locationId)))
      .orderBy(asc(shops.name))
      .limit(MAX_CHOICES);
  }

  findProducts(shopId: string, tx: Executor) {
    return this.selectProducts(tx)
      .where(and(available, eq(products.shopId, shopId)))
      .orderBy(asc(products.name))
      .limit(MAX_CHOICES);
  }

  async findProduct(productId: string, tx: Executor) {
    const [product] = await this.selectProducts(tx).where(
      and(available, eq(products.id, productId)),
    );
    return product;
  }

  private selectProducts(tx: Executor) {
    return tx
      .select({
        id: products.id,
        name: products.name,
        priceTzs: products.priceTzs,
        quantity: products.quantity,
      })
      .from(products)
      .innerJoin(shops, eq(products.shopId, shops.id))
      .innerJoin(sellers, eq(shops.sellerId, sellers.id))
      .$dynamic();
  }
}
