import { asc, eq, sql } from 'drizzle-orm';
import request from 'supertest';
import { notifications, orders } from '../src/database/schema';
import { NotificationsRepository } from '../src/modules/notifications/notifications.repository';
import { NotificationsService } from '../src/modules/notifications/notifications.service';
import { SmsProvider } from '../src/modules/notifications/sms.provider';
import { OrdersService } from '../src/modules/orders/orders.service';
import { as, FARMER, orderAnswers, startTestApp, TestApp } from './support';

describe('SMS and reports (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await startTestApp();
  });
  beforeEach(() => t.reset());
  afterEach(() => jest.restoreAllMocks());
  afterAll(() => t?.app.close());

  const messages = () =>
    t.db.select().from(notifications).orderBy(asc(notifications.createdAt));

  async function place(quantity = 2) {
    await t.dial(orderAnswers(quantity));
    const [order] = await t.db.select().from(orders);
    return order;
  }

  const act = (id: string, action: string) =>
    request(t.http)
      .post(`/api/orders/${id}/${action}`)
      .set(as(t.token))
      .expect(200);

  it('tells the farmer when an order is placed and collected', async () => {
    const order = await place();
    await act(order.id, 'collect');
    const rows = await messages();
    expect(rows.map((row) => row.type)).toEqual(['placed', 'collected']);
    expect(rows[0].phone).toBe(FARMER);
    expect(rows[0].body).toContain(`Oda ${order.reference}: UREA 50kg x2`);
    expect(rows[0].body).toContain('Asha Agro (0712000001)');
  });

  it('tells the farmer when the seller cancels or time runs out', async () => {
    await act((await place()).id, 'cancel');
    expect((await messages()).at(-1)!.type).toBe('cancelled');

    await t.reset();
    await place();
    await t.db.update(orders).set({ collectBefore: new Date(0) });
    await t.app.get(OrdersService).expireOverdue();
    expect((await messages()).at(-1)!.type).toBe('expired');
  });

  it('sends no SMS when the farmer cancels on the phone', async () => {
    await place();
    await t.dial(['3', '1', '1', '1']);
    expect((await messages()).map((row) => row.type)).toEqual(['placed']);
  });

  it('sends each message once, even with several workers', async () => {
    await place();
    const send = jest.spyOn(t.app.get(SmsProvider), 'send');
    const service = t.app.get(NotificationsService);
    await Promise.all([service.sendDue(), service.sendDue()]);
    await service.sendDue();
    // The background job may have sent it first, so check the result too.
    expect(send.mock.calls.length).toBeLessThanOrEqual(1);
    const [row] = await messages();
    expect(row).toMatchObject({ status: 'simulated', attempts: 1 });
  });

  it('tries again after a failure, then gives up', async () => {
    const send = jest
      .spyOn(t.app.get(SmsProvider), 'send')
      .mockRejectedValue(new Error('InsufficientBalance'));
    await place();
    const service = t.app.get(NotificationsService);
    for (let i = 0; i < 7; i++) {
      await t.db.update(notifications).set({ nextAttemptAt: new Date(0) });
      await service.sendDue();
    }
    expect(send).toHaveBeenCalledTimes(5);
    expect((await messages())[0]).toMatchObject({
      status: 'failed',
      lastError: 'InsufficientBalance',
    });
    expect(await t.app.get(NotificationsRepository).claimDue(10)).toHaveLength(
      0,
    );
  });

  it("lists only the seller's own messages", async () => {
    const order = await place();
    const list = (token: string) =>
      request(t.http).get('/api/notifications').set(as(token)).expect(200);
    expect((await list(t.token)).body).toMatchObject({
      total: 1,
      items: [{ type: 'placed', order: { reference: order.reference } }],
    });
    expect((await list(t.otherToken)).body).toMatchObject({ total: 0 });
  });

  it('reports totals, days, best sellers and low stock', async () => {
    await t.dial(orderAnswers(2));
    await t.dial(orderAnswers(3));
    await t.dial(orderAnswers(15), '+255754000222');
    const all = await t.db.select().from(orders).orderBy(asc(orders.quantity));
    await act(all[0].id, 'collect');
    await act(all[1].id, 'cancel');
    // An old sale must not be counted in the 7-day figures.
    await t.db.insert(orders).values({
      ...all[0],
      id: undefined,
      reference: 'MK-OLD222',
      status: 'collected',
      createdAt: sql`now() - interval '20 days'`,
      updatedAt: sql`now() - interval '20 days'`,
    });

    const get = (days: number, token = t.token) =>
      request(t.http).get(`/api/reports/summary?days=${days}`).set(as(token));
    const { body } = (await get(7).expect(200)) as {
      body: { daily: { placed: number; collectedTzs: number }[] };
    };
    expect(body).toMatchObject({
      totals: {
        waiting: 1,
        waitingTzs: 15 * 72000,
        placed: 3,
        collected: 1,
        collectedTzs: 144000,
        missed: 1,
      },
      topProducts: [{ name: 'UREA 50kg', bags: 2, totalTzs: 144000 }],
      lowStock: [{ name: 'UREA 50kg', quantity: 3 }],
    });
    expect(body.daily).toHaveLength(7);
    expect(body.daily.at(-1)).toMatchObject({
      placed: 3,
      collectedTzs: 144000,
    });

    const month = (await get(30)).body as typeof body;
    expect(month).toMatchObject({ totals: { collected: 2 } });
    expect(month.daily[9]).toMatchObject({ placed: 1, collectedTzs: 144000 });

    expect((await get(7, t.otherToken)).body).toMatchObject({
      totals: { waiting: 0, collectedTzs: 0 },
      topProducts: [],
      lowStock: [],
    });
    await get(5).expect(400);
    await t.db.delete(orders).where(eq(orders.reference, 'MK-OLD222'));
  });
});
