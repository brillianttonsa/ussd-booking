import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';

/** Runs before the app is loaded and points it at the test database. */
// process.loadEnvFile() does not work here: Jest gives tests a copy of process.env.
if (existsSync('.env')) {
  const file = parseEnv(readFileSync('.env', 'utf8'));
  process.env = { ...file, ...process.env };
}

const url = process.env.TEST_DATABASE_URL;
// The tests erase all data, so refuse anything not clearly a test database.
if (!url || !new URL(url).pathname.endsWith('_test')) {
  throw new Error('TEST_DATABASE_URL must be set and its name end in _test');
}

// Test files run in parallel, so every Jest worker gets its own database.
const workerUrl = `${url}_${process.env.JEST_WORKER_ID ?? '1'}`;

Object.assign(process.env, {
  NODE_ENV: 'test',
  DATABASE_URL: workerUrl,
  JWT_SECRET: 'end-to-end-test-secret-of-32-characters',
  USSD_CALLBACK_KEY: 'test-key',
  SMS_PROVIDER: 'log', // never send real messages from tests
  ORDER_COLLECTION_HOURS: '24',
  ORDER_MAX_BAGS: '50',
  ORDER_MAX_OPEN_PER_PHONE: '3',
});
