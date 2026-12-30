import { defineConfig } from 'drizzle-kit';

/** Used only by `npm run db:generate` to turn schema changes into SQL files. */
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
});
