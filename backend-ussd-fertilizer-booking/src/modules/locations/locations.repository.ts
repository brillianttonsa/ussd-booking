import { Inject, Injectable } from '@nestjs/common';
import { asc, eq } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database } from '../../database/database.module';
import { locations } from '../../database/schema';

@Injectable()
export class LocationsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  findAll() {
    return this.db
      .select({ id: locations.id, name: locations.name })
      .from(locations)
      .orderBy(asc(locations.name));
  }

  async exists(id: number): Promise<boolean> {
    const rows = await this.db
      .select({ id: locations.id })
      .from(locations)
      .where(eq(locations.id, id));
    return rows.length > 0;
  }
}
