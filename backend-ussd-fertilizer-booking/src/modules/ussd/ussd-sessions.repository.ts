import { Inject, Injectable } from '@nestjs/common';
import { eq, lte } from 'drizzle-orm';
import { DB } from '../../database/database.module';
import type { Database, Executor } from '../../database/database.module';
import { ussdSessions } from '../../database/schema';
import type { UssdState } from './ussd.types';

type SessionUpdate = Partial<
  Omit<typeof ussdSessions.$inferInsert, 'id' | 'phone'>
>;

@Injectable()
export class UssdSessionsRepository {
  constructor(@Inject(DB) private readonly db: Database) {}

  /** Does nothing if the session exists, e.g. on a gateway retry. */
  async createIfMissing(
    id: string,
    phone: string,
    state: UssdState,
    expiresAt: Date,
    tx: Executor,
  ) {
    await tx
      .insert(ussdSessions)
      .values({ id, phone, state, expiresAt })
      .onConflictDoNothing();
  }

  /** Loads the session and locks it until the transaction ends. */
  async findForUpdate(id: string, tx: Executor) {
    const [session] = await tx
      .select()
      .from(ussdSessions)
      .where(eq(ussdSessions.id, id))
      .for('update');
    return session;
  }

  async update(id: string, data: SessionUpdate, tx: Executor) {
    await tx.update(ussdSessions).set(data).where(eq(ussdSessions.id, id));
  }

  async deleteExpired(now: Date) {
    await this.db.delete(ussdSessions).where(lte(ussdSessions.expiresAt, now));
  }
}
