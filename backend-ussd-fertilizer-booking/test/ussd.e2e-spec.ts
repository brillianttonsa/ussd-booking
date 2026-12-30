import { eq } from 'drizzle-orm';
import request from 'supertest';
import { orders, products } from '../src/database/schema';
import { OrdersService } from '../src/modules/orders/orders.service';
import { as, FARMER, orderAnswers, startTestApp, TestApp } from './support';

describe('USSD orders (e2e)', () => {
  let t: TestApp;
  let app: TestApp['app'];
  let db: TestApp['db'];
  let http: TestApp['http'];
  let token: TestApp['token'];
  let productId: TestApp['productId'];
  let send: TestApp['send'];
  let dial: TestApp['dial'];
  let stock: TestApp['stock'];

  beforeAll(async () => {
    t = await startTestApp();
    ({ app, db, http, token, productId, send, dial, stock } = t);
  });
  beforeEach(() => t.reset());
  afterAll(() => t?.app.close());

  describe('farmer on USSD', () => {
    it('places an order that deducts stock and reaches the seller', async () => {
      const { screens, last } = await dial(orderAnswers(3, 'Juma Farmer'));
      screens.forEach((s) => expect(s.length).toBeLessThanOrEqual(182));
      expect(screens[1]).toContain('1 Ifakara');
      expect(screens[1]).not.toContain('Kilosa'); // no shop there
      expect(screens[3]).toContain('1 UREA 50kg 72,000 (20)');
      expect(last).toMatch(/^END Oda imepokelewa!\nNamba: MK-/);
      expect(await stock()).toBe(17);

      const response = await request(http)
        .get('/api/orders?status=pending')
        .set(as(token))
        .expect(200);
      const { items } = response.body as {
        items: { createdAt: string; collectBefore: string }[];
      };
      expect(items).toHaveLength(1);
      expect(items[0]).toMatchObject({
        farmerName: 'Juma Farmer',
        farmerPhone: FARMER,
        productName: 'UREA 50kg',
        quantity: 3,
        totalTzs: 216000,
        status: 'pending',
      });
      const hours =
        (Date.parse(items[0].collectBefore) - Date.parse(items[0].createdAt)) /
        3_600_000;
      expect(hours).toBeCloseTo(24, 1);
    });

    it('checks prices and continues to an order', async () => {
      const { screens } = await dial(['2', '1', '1', '1', '1']);
      expect(screens[4]).toContain('Bei TZS 72,000\nIpo mifuko 20');
      expect(screens[5]).toContain('Weka idadi ya mifuko (1-20)');
    });

    it('goes back, and asks again after a wrong answer', async () => {
      const { screens } = await dial(['1', '1', '0', '9', '1', '1', '1', '21']);
      expect(screens[3]).toContain('Chagua eneo');
      expect(screens[4]).toMatch(/^CON Chaguo si sahihi\.\nChagua eneo/);
      expect(screens[8]).toMatch(/^CON Idadi si sahihi/);
      expect(await stock()).toBe(20);
    });

    it('creates one order when the gateway repeats the confirmation', async () => {
      const answers = orderAnswers(2);
      const { sessionId, last } = await dial(answers);
      const repeats = await Promise.all(
        [1, 2, 3].map(() => send(sessionId, answers.join('*'))),
      );
      repeats.forEach((repeat) => expect(repeat.text).toBe(last));
      expect(await db.$count(orders)).toBe(1);
      expect(await stock()).toBe(18);
    });

    it('creates one order when confirmations arrive together', async () => {
      const answers = orderAnswers(2);
      const { sessionId } = await dial(answers.slice(0, -1));
      const replies = await Promise.all(
        [1, 2, 3, 4].map(() => send(sessionId, answers.join('*'))),
      );
      expect(new Set(replies.map((r) => r.text)).size).toBe(1);
      expect(await db.$count(orders)).toBe(1);
      expect(await stock()).toBe(18);
    });

    it('never oversells, and survives more callers than connections', async () => {
      await db
        .update(products)
        .set({ quantity: 5 })
        .where(eq(products.id, productId));
      // 30 farmers at once, while the pool has 10 connections.
      const results = await Promise.all(
        Array.from({ length: 30 }, (_, i) =>
          dial(orderAnswers(1), `+2557550000${String(i).padStart(2, '0')}`),
        ),
      );
      const accepted = results.filter((r) => r.last.includes('imepokelewa'));
      expect(accepted).toHaveLength(5);
      results.forEach((r) => expect(r.last).not.toContain('hitilafu'));
      expect(await stock()).toBe(0);
      expect(await db.$count(orders)).toBe(5);
    });

    it('refuses the order when the price changed during the call', async () => {
      const answers = orderAnswers(1);
      const { sessionId } = await dial(answers.slice(0, -1));
      await db
        .update(products)
        .set({ priceTzs: 80000 })
        .where(eq(products.id, productId));
      const reply = await send(sessionId, answers.join('*'));
      expect(reply.text).toMatch(/^END .*bei imebadilika/);
      expect(await stock()).toBe(20);
    });

    it('limits open orders per phone', async () => {
      for (let i = 0; i < 3; i++) await dial(orderAnswers(1));
      expect((await dial(orderAnswers(1))).last).toMatch(/^END Una oda 3/);
      expect(await stock()).toBe(17);
    });

    it('follows up and cancels, returning the bags', async () => {
      await dial(orderAnswers(4));
      expect(await stock()).toBe(16);
      const { screens, last } = await dial(['3', '1', '1', '1']);
      expect(screens[1]).toMatch(/1 MK-\w{6} Haijachukuliwa/);
      expect(screens[2]).toContain('1 Ghairi oda');
      expect(last).toMatch(/^END Oda MK-\w{6} imeghairiwa/);
      expect(await stock()).toBe(20);
    });

    it("does not show another farmer's orders", async () => {
      await dial(orderAnswers(1));
      expect((await dial(['3'], '+255754000222')).last).toBe(
        'END Huna oda yoyote.',
      );
    });

    it('rejects a missing key and an unknown session', async () => {
      await request(http)
        .post('/api/ussd/callback')
        .send({ sessionId: 'x', phoneNumber: FARMER, text: '' })
        .expect(401);
      expect((await send('unknown', '1*1')).text).toMatch(/^END Muda umeisha/);
    });
  });

  describe('closing orders', () => {
    const placeOne = async () => {
      await dial(orderAnswers(2));
      const [order] = await db.select().from(orders);
      return order.id;
    };
    const act = (id: string, action: string) =>
      request(http).post(`/api/orders/${id}/${action}`).set(as(token));

    it('keeps the bags out of stock once collected', async () => {
      const id = await placeOne();
      const response = await act(id, 'collect').expect(200);
      expect(response.body).toMatchObject({ status: 'collected' });
      await act(id, 'cancel').expect(409);
      expect(await stock()).toBe(18);
    });

    it('returns the bags only once when cancels race', async () => {
      const id = await placeOne();
      const replies = await Promise.all([1, 2, 3].map(() => act(id, 'cancel')));
      expect(replies.map((r) => r.status).sort()).toEqual([200, 409, 409]);
      expect(await stock()).toBe(20);
    });

    it('expires overdue orders only and returns the bags', async () => {
      const id = await placeOne();
      const service = app.get(OrdersService);
      expect(await service.expireOverdue()).toBe(0);
      await db
        .update(orders)
        .set({ collectBefore: new Date(Date.now() - 1000) })
        .where(eq(orders.id, id));
      expect(await service.expireOverdue()).toBe(1);
      expect(await service.expireOverdue()).toBe(0);
      expect(await stock()).toBe(20);
      await act(id, 'collect').expect(409);
    });
  });
});
