import { Global, Inject, Module, OnApplicationShutdown } from '@nestjs/common';
import { drizzle, NodePgDatabase } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '../config/env';
import * as schema from './schema';

const POOL = Symbol('POOL');
/** Injection token for the Drizzle client. */
export const DB = Symbol('DB');

export type Database = NodePgDatabase<typeof schema>;
/** An open transaction. */
export type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
/** Anything that can run a query: the database itself or a transaction. */
export type Executor = Database | Transaction;

/** Opens one PostgreSQL connection pool and shares it with every module. */
@Global()
@Module({
  providers: [
    {
      provide: POOL,
      useFactory: () => {
        const pool = new Pool({
          connectionString: env.databaseUrl,
          connectionTimeoutMillis: 5000,
        });
        // An idle connection can drop (e.g. a database restart). Without this
        // listener Node would crash; the pool simply opens a new connection.
        pool.on('error', (error) =>
          console.error('Idle PostgreSQL connection lost:', error.message),
        );
        return pool;
      },
    },
    {
      provide: DB,
      inject: [POOL],
      useFactory: (pool: Pool) => drizzle(pool, { schema }),
    },
  ],
  exports: [DB],
})
export class DatabaseModule implements OnApplicationShutdown {
  constructor(@Inject(POOL) private readonly pool: Pool) {}

  async onApplicationShutdown() {
    await this.pool.end();
  }
}
