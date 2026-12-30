import { env } from '../../config/env';
import { createDatabase } from '../setup';

/** `npm run db:create` - creates the database named in DATABASE_URL. */
createDatabase(env.databaseUrl)
  .then((created) =>
    console.log(created ? 'Database created.' : 'Database already exists.'),
  )
  .catch((error: Error) => {
    console.error('Could not create the database:', error.message);
    process.exitCode = 1;
  });
