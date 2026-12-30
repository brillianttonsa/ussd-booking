import { Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { OrdersService } from './orders.service';

/**
 * Once a minute, returns the bags of uncollected orders to stock.
 * Running it on several servers at once is safe: each order closes only once.
 */
@Injectable()
export class OrdersExpiryJob {
  private readonly logger = new Logger(OrdersExpiryJob.name);
  private running = false;

  constructor(private readonly orders: OrdersService) {}

  @Interval(60_000)
  async run() {
    if (this.running) return;
    this.running = true;
    try {
      const expired = await this.orders.expireOverdue();
      if (expired) this.logger.log(`Expired ${expired} uncollected order(s)`);
    } catch (error) {
      this.logger.error('Could not expire orders; will retry', error);
    } finally {
      this.running = false;
    }
  }
}
