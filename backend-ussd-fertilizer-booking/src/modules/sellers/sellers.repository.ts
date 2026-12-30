import { Inject, Injectable } from '@nestjs/common';
import { eq } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database } from '../../database/database.module';
import { Seller, sellers } from '../../database/schema';

@Injectable()
export class SellersRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  async create(
    data: Pick<Seller, 'name' | 'phone' | 'passwordHash'>,
  ): Promise<Seller> {
    const [seller] = await this.db.insert(sellers).values(data).returning();
    return seller;
  }

  async findByPhone(phone: string): Promise<Seller | undefined> {
    const [seller] = await this.db
      .select()
      .from(sellers)
      .where(eq(sellers.phone, phone));
    return seller;
  }

  async findById(id: string): Promise<Seller | undefined> {
    const [seller] = await this.db
      .select()
      .from(sellers)
      .where(eq(sellers.id, id));
    return seller;
  }
}
