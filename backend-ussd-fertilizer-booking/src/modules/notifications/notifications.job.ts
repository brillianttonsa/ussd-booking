import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { env } from '../../config/env';
import { NotificationsService } from './notifications.service';

/** Sends waiting SMS messages every 5 seconds. */
@Injectable()
export class NotificationsJob implements OnApplicationBootstrap {
  private readonly logger = new Logger(NotificationsJob.name);
  private running = false;

  constructor(private readonly notifications: NotificationsService) {}

  onApplicationBootstrap() {
    if (env.isProduction && env.sms.provider === 'log') {
      this.logger.warn('SMS_PROVIDER is "log": farmers receive no SMS');
    }
  }

  @Interval(5_000)
  async run() {
    if (this.running) return;
    this.running = true;
    try {
      await this.notifications.sendDue();
    } catch (error) {
      this.logger.error('Could not send messages; will retry', error);
    } finally {
      this.running = false;
    }
  }
}
