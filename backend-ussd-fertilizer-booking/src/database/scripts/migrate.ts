import { env } from '../../config/env';
import { runMigrations } from '../setup';

/** `npm run db:migrate` - applies new files from ./drizzle to the database. */
runMigrations(env.databaseUrl)
  .then(() => console.log('Migrations applied.'))
  .catch((error: Error) => {
    console.error('Migration failed:', error.message, error.cause ?? '');
    process.exitCode = 1;
  });
