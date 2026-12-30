import { sql } from 'drizzle-orm';
import {
  bigint,
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import type { UssdState } from '../modules/ussd/ussd.types';

/*
 * After changing this file run `npm run db:generate` to create a migration,
 * then `npm run db:migrate` to apply it.
 *
 *   locations 1--* shops *--1 sellers
 *                  shops 1--* products 1--* orders
 *
 * There is no farmers table on purpose: a farmer has no account, so the name
 * and phone number live on the order itself.
 */

const createdAt = () =>
  timestamp('created_at', { withTimezone: true }).notNull().defaultNow();

const updatedAt = () =>
  timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date());

/** Places a farmer can choose from on the USSD menu. */
export const locations = pgTable('locations', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 40 }).notNull().unique(),
  createdAt: createdAt(),
});

/** Fertilizer sellers. They log in with phone + password. */
export const sellers = pgTable('sellers', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 80 }).notNull(),
  phone: varchar('phone', { length: 13 }).notNull().unique(),
  /** bcrypt hash; never returned by the API. */
  passwordHash: text('password_hash').notNull(),
  /** false blocks login and hides all of the seller's shops from farmers. */
  active: boolean('active').notNull().default(true),
  createdAt: createdAt(),
});

export const shops = pgTable(
  'shops',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    sellerId: uuid('seller_id')
      .notNull()
      .references(() => sellers.id),
    locationId: integer('location_id')
      .notNull()
      .references(() => locations.id),
    name: varchar('name', { length: 40 }).notNull(),
    createdAt: createdAt(),
  },
  (table) => [
    index('shops_location_idx').on(table.locationId),
    // A seller cannot register the same shop name twice.
    uniqueIndex('shops_seller_name_unique').on(
      table.sellerId,
      sql`lower(${table.name})`,
    ),
  ],
);

/** What a shop sells, with its current price and stock. */
export const products = pgTable(
  'products',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    shopId: uuid('shop_id')
      .notNull()
      .references(() => shops.id),
    /** Includes the bag size, e.g. "UREA 50kg". */
    name: varchar('name', { length: 40 }).notNull(),
    /** Bags free to order. Bags held by open orders are already deducted. */
    quantity: integer('quantity').notNull(),
    priceTzs: integer('price_tzs').notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    uniqueIndex('products_shop_name_unique').on(
      table.shopId,
      sql`lower(${table.name})`,
    ),
    // Last line of defence against overselling, whatever the code does.
    check('products_quantity_not_negative', sql`${table.quantity} >= 0`),
    check('products_price_positive', sql`${table.priceTzs} > 0`),
  ],
);

export const orderStatus = pgEnum('order_status', [
  'pending', // stock deducted, waiting for the farmer to collect
  'collected', // farmer took the bags
  'cancelled', // by farmer or seller; stock returned
  'expired', // not collected in time; stock returned
]);

export const orders = pgTable(
  'orders',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    /** Short code the farmer shows at the shop, e.g. MK-7F3K2Q. */
    reference: varchar('reference', { length: 12 }).notNull().unique(),
    shopId: uuid('shop_id')
      .notNull()
      .references(() => shops.id),
    productId: uuid('product_id')
      .notNull()
      .references(() => products.id),
    /** Name and price are copied so later product edits never change an order. */
    productName: varchar('product_name', { length: 40 }).notNull(),
    unitPriceTzs: integer('unit_price_tzs').notNull(),
    quantity: integer('quantity').notNull(),
    totalTzs: bigint('total_tzs', { mode: 'number' }).notNull(),
    farmerName: varchar('farmer_name', { length: 40 }).notNull(),
    farmerPhone: varchar('farmer_phone', { length: 13 }).notNull(),
    status: orderStatus('status').notNull().default('pending'),
    collectBefore: timestamp('collect_before', {
      withTimezone: true,
    }).notNull(),
    createdAt: createdAt(),
    updatedAt: updatedAt(),
  },
  (table) => [
    index('orders_shop_created_idx').on(table.shopId, table.createdAt),
    index('orders_phone_created_idx').on(table.farmerPhone, table.createdAt),
    // Small index used by the job that expires uncollected orders.
    index('orders_pending_deadline_idx')
      .on(table.collectBefore)
      .where(sql`${table.status} = 'pending'`),
    check('orders_quantity_positive', sql`${table.quantity} > 0`),
  ],
);

export const notificationType = pgEnum('notification_type', [
  'placed',
  'collected',
  'cancelled',
  'expired',
]);

export const notificationStatus = pgEnum('notification_status', [
  'queued', // waiting to be sent, or to be tried again
  'sent', // accepted by the SMS provider
  'failed', // given up after several attempts
  'simulated', // test mode: written to the log, no real SMS
]);

/**
 * SMS messages to farmers. A message is saved in the same transaction as the
 * order change it describes, then sent by a background job. So an SMS is never
 * lost, and a slow SMS provider never delays an order.
 */
export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    orderId: uuid('order_id')
      .notNull()
      .references(() => orders.id, { onDelete: 'cascade' }),
    type: notificationType('type').notNull(),
    phone: varchar('phone', { length: 13 }).notNull(),
    body: text('body').notNull(),
    status: notificationStatus('status').notNull().default('queued'),
    attempts: integer('attempts').notNull().default(0),
    nextAttemptAt: timestamp('next_attempt_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** The provider's id, useful when asking them about a message. */
    providerId: text('provider_id'),
    lastError: text('last_error'),
    sentAt: timestamp('sent_at', { withTimezone: true }),
    createdAt: createdAt(),
  },
  (table) => [
    index('notifications_order_idx').on(table.orderId),
    // Small index used by the job that sends messages.
    index('notifications_queue_idx')
      .on(table.nextAttemptAt)
      .where(sql`${table.status} = 'queued'`),
  ],
);

/**
 * Where each caller is in the USSD menu. Rows are temporary: they are deleted
 * a few minutes after the call. Keeping them in the database (not in memory)
 * means a restart or a second server does not break calls in progress.
 */
export const ussdSessions = pgTable(
  'ussd_sessions',
  {
    id: varchar('id', { length: 160 }).primaryKey(),
    phone: varchar('phone', { length: 13 }).notNull(),
    state: jsonb('state').$type<UssdState>().notNull(),
    /** Last request and its answer, replayed when the gateway retries. */
    lastText: text('last_text'),
    lastReply: text('last_reply'),
    ended: boolean('ended').notNull().default(false),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [index('ussd_sessions_expires_idx').on(table.expiresAt)],
);

export type Location = typeof locations.$inferSelect;
export type Seller = typeof sellers.$inferSelect;
export type Shop = typeof shops.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderStatus = Order['status'];
export type Notification = typeof notifications.$inferSelect;
export type NotificationType = Notification['type'];
