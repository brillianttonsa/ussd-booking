import { existsSync } from 'node:fs';

/**
 * All configuration is read and validated here, once, at startup.
 * A missing or unsafe value stops the app immediately instead of failing later
 * in the middle of a farmer's order.
 */

// Real environment variables always win over values in the .env file.
if (existsSync('.env')) process.loadEnvFile('.env');

function required(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing environment variable ${name}. See .env.example`);
  }
  return value;
}

function integer(name: string, fallback: number, min: number, max: number) {
  const value = Number(process.env[name]?.trim() || fallback);
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new Error(`${name} must be a whole number from ${min} to ${max}`);
  }
  return value;
}

/** SMS settings. "log" is test mode: messages are saved but not really sent. */
function smsSettings() {
  const provider = process.env.SMS_PROVIDER?.trim() || 'log';
  if (provider === 'log') return { provider: 'log' as const };
  if (provider !== 'africastalking') {
    throw new Error('SMS_PROVIDER must be "log" or "africastalking"');
  }
  return {
    provider: 'africastalking' as const,
    username: required('AT_USERNAME'),
    apiKey: required('AT_API_KEY'),
    /** Registered sender name; the provider's default is used without it. */
    senderId: process.env.AT_SENDER_ID?.trim() || null,
  };
}

function loadEnv() {
  const isProduction = process.env.NODE_ENV === 'production';

  const jwtSecret = required('JWT_SECRET');
  if (jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must have at least 32 characters');
  }

  // Without this key anybody could post fake USSD orders and empty the stock.
  const ussdCallbackKey = process.env.USSD_CALLBACK_KEY?.trim() || null;
  if (isProduction && !ussdCallbackKey) {
    throw new Error('USSD_CALLBACK_KEY is required in production');
  }

  return {
    isProduction,
    port: integer('PORT', 4000, 1, 65535),
    databaseUrl: required('DATABASE_URL'),
    jwtSecret,
    ussdCallbackKey,
    sms: smsSettings(),
    /** Browser origins allowed to call the API (the seller dashboard). */
    corsOrigins: (process.env.CORS_ORIGINS ?? 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    /** Number of reverse proxies in front of the app; needed for real client IPs. */
    trustProxy: integer('TRUST_PROXY', 0, 0, 10),
    swaggerEnabled: !isProduction || process.env.SWAGGER_ENABLED === 'true',
    /** Hours a farmer has to collect. The business rule caps this at 2 days. */
    collectionHours: integer('ORDER_COLLECTION_HOURS', 24, 1, 48),
    /** Limits that stop one phone from locking up a shop's whole stock. */
    maxBagsPerOrder: integer('ORDER_MAX_BAGS', 50, 1, 1000),
    maxOpenOrdersPerPhone: integer('ORDER_MAX_OPEN_PER_PHONE', 3, 1, 50),
  };
}

export const env = loadEnv();
