import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { eq, sql } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { DB, Database } from '../src/database/database.module';
import {
  locations,
  notifications,
  orders,
  products,
  sellers,
  ussdSessions,
} from '../src/database/schema';
import { createDatabase, runMigrations } from '../src/database/setup';

export const FARMER = '+255754000111';
export const PRICE = 72000;

/** Request header for a signed-in seller. */
export const as = (bearer: string) => ({ Authorization: `Bearer ${bearer}` });

/** order -> location 1 -> shop 1 -> product 1 -> quantity -> name -> confirm */
export const orderAnswers = (quantity: number, name = 'Juma Farmer') => [
  '1',
  '1',
  '1',
  '1',
  String(quantity),
  name,
  '1',
];

/**
 * Starts the real app on an empty test database holding one shop with one
 * product (20 bags), and returns helpers to use it.
 */
export async function startTestApp() {
  await createDatabase(process.env.DATABASE_URL!);
  await runMigrations(process.env.DATABASE_URL!);

  const module = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();
  const app = module.createNestApplication<NestExpressApplication>();
  configureApp(app);
  await app.init();
  const http = app.getHttpServer();
  const db = app.get<Database>(DB);

  const register = async (name: string, phone: string) => {
    const response = await request(http)
      .post('/api/auth/register')
      .send({ name, phone, password: 'Mbolea123!' })
      .expect(201);
    return (response.body as { accessToken: string }).accessToken;
  };

  await db.execute(
    sql`truncate ${ussdSessions}, ${notifications}, ${orders}, ${products}, shops, ${sellers}, ${locations} restart identity`,
  );
  await db.insert(locations).values([{ name: 'Ifakara' }, { name: 'Kilosa' }]);

  const token = await register('Asha Mushi', '0712000001');
  const otherToken = await register('Juma Kileo', '0712000002');
  const shop = await request(http)
    .post('/api/shops')
    .set(as(token))
    .send({ name: 'Asha Agro', locationId: 1 })
    .expect(201);
  const shopId = (shop.body as { id: string }).id;
  const product = await request(http)
    .post(`/api/shops/${shopId}/products`)
    .set(as(token))
    .send({ name: 'UREA 50kg', quantity: 20, priceTzs: PRICE })
    .expect(201);
  const productId = (product.body as { id: string }).id;

  const send = (sessionId: string, text: string, phoneNumber = FARMER) =>
    request(http)
      .post('/api/ussd/callback?key=test-key')
      .type('form')
      .send({ sessionId, phoneNumber, text });

  /** Dials and presses each answer in turn. Returns every screen. */
  async function dial(answers: string[], phone = FARMER) {
    const sessionId = randomUUID();
    const screens = [(await send(sessionId, '', phone)).text];
    for (let i = 1; i <= answers.length; i++) {
      const text = answers.slice(0, i).join('*');
      screens.push((await send(sessionId, text, phone)).text);
    }
    return { sessionId, screens, last: screens.at(-1)! };
  }

  const stock = async () => {
    const [row] = await db
      .select()
      .from(products)
      .where(eq(products.id, productId));
    return row.quantity;
  };

  /** Before each test: no orders and a full stock again. */
  const reset = async () => {
    await db.delete(orders);
    await db
      .update(products)
      .set({ quantity: 20, priceTzs: PRICE })
      .where(eq(products.id, productId));
  };

  return {
    app,
    db,
    http,
    token,
    otherToken,
    shopId,
    productId,
    send,
    dial,
    stock,
    reset,
  };
}

export type TestApp = Awaited<ReturnType<typeof startTestApp>>;
