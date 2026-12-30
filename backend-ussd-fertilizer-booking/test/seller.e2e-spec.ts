import { eq } from 'drizzle-orm';
import request from 'supertest';
import { orders, sellers } from '../src/database/schema';
import { as, orderAnswers, PRICE, startTestApp, TestApp } from './support';

describe('Seller API (e2e)', () => {
  let t: TestApp;
  let db: TestApp['db'];
  let http: TestApp['http'];
  let token: TestApp['token'];
  let otherToken: TestApp['otherToken'];
  let shopId: TestApp['shopId'];
  let productId: TestApp['productId'];
  let dial: TestApp['dial'];

  beforeAll(async () => {
    t = await startTestApp();
    ({ db, http, token, otherToken, shopId, productId, dial } = t);
  });
  beforeEach(() => t.reset());
  afterAll(() => t?.app.close());

  describe('seller API', () => {
    it('reports health', () =>
      request(http).get('/api/health').expect(200, { status: 'ok' }));

    it('logs in with any phone format and never returns the hash', async () => {
      const response = await request(http)
        .post('/api/auth/login')
        .send({ phone: '255712000001', password: 'Mbolea123!' })
        .expect(200);
      expect(response.body).toMatchObject({
        seller: { name: 'Asha Mushi', phone: '+255712000001', active: true },
      });
      expect(response.text).not.toMatch(/hash/i);
    });

    it('rejects bad credentials, duplicates and missing tokens', async () => {
      await request(http)
        .post('/api/auth/login')
        .send({ phone: '0712000001', password: 'wrong-password' })
        .expect(401);
      await request(http)
        .post('/api/auth/register')
        .send({ name: 'Again', phone: '+255712000001', password: 'Mbolea123!' })
        .expect(409);
      await request(http).get('/api/shops').expect(401);
    });

    it('validates input', async () => {
      const post = (body: object) =>
        request(http)
          .post(`/api/shops/${shopId}/products`)
          .set(as(token))
          .send(body);
      await post({ name: 'DAP', quantity: -1, priceTzs: 1 }).expect(400);
      await post({ name: 'DAP', quantity: 1, priceTzs: 0 }).expect(400);
      await post({ name: 'urea 50KG', quantity: 1, priceTzs: 1 }).expect(409);
      await request(http)
        .post('/api/shops')
        .set(as(token))
        .send({ name: 'Nowhere', locationId: 999 })
        .expect(400);
      const patch = (body: object) =>
        request(http)
          .patch(`/api/shops/${shopId}/products/${productId}`)
          .set(as(token))
          .send(body);
      await patch({}).expect(400);
      await patch({ quantity: null }).expect(400);
      await request(http)
        .get('/api/orders?status=wrong')
        .set(as(token))
        .expect(400);
    });

    it('updates and restocks a product', async () => {
      const url = `/api/shops/${shopId}/products/${productId}`;
      await request(http)
        .patch(url)
        .set(as(token))
        .send({ quantity: 5 })
        .expect(200);
      const response = await request(http)
        .post(`${url}/restock`)
        .set(as(token))
        .send({ quantity: 10 })
        .expect(200);
      expect(response.body).toMatchObject({ quantity: 15, priceTzs: PRICE });
    });

    it('finds an order by reference, name or phone', async () => {
      await dial(orderAnswers(1));
      const [{ reference }] = await db.select().from(orders);
      const total = async (search: string) => {
        const response = await request(http)
          .get('/api/orders')
          .query({ search })
          .set(as(token))
          .expect(200);
        return (response.body as { total: number }).total;
      };
      expect(await total(reference.slice(3).toLowerCase())).toBe(1);
      expect(await total('juma')).toBe(1);
      expect(await total('0754000')).toBe(1);
      expect(await total('%')).toBe(0);
      expect(await total('nobody')).toBe(0);
    });

    it("hides one seller's data from another", async () => {
      const { last } = await dial(orderAnswers(1));
      expect(last).toMatch(/^END Oda imepokelewa/);
      const [order] = await db.select().from(orders);
      const other = as(otherToken);

      await request(http).get(`/api/shops/${shopId}`).set(other).expect(404);
      await request(http)
        .patch(`/api/shops/${shopId}/products/${productId}`)
        .set(other)
        .send({ quantity: 0 })
        .expect(404);
      await request(http).get(`/api/orders/${order.id}`).set(other).expect(404);
      await request(http)
        .post(`/api/orders/${order.id}/cancel`)
        .set(other)
        .expect(404);
      const list = await request(http).get('/api/orders').set(other);
      expect(list.body).toMatchObject({ items: [], total: 0 });
    });

    it('blocks a deactivated seller at once and hides the shop', async () => {
      const setActive = (active: boolean) =>
        db
          .update(sellers)
          .set({ active })
          .where(eq(sellers.phone, '+255712000001'));
      await setActive(false);
      try {
        await request(http).get('/api/shops').set(as(token)).expect(401);
        expect((await dial(['1'])).last).toMatch(/^END .*hakuna mbolea/);
      } finally {
        await setActive(true);
      }
    });
  });
});
