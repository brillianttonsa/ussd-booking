import { Injectable, Logger } from '@nestjs/common';
import type { Executor } from '../../database/database.module';
import type { Notification, NotificationType } from '../../database/schema';
import { buildMessage } from './messages';
import { NotificationsRepository } from './notifications.repository';
import { SmsProvider } from './sms.provider';

const BATCH = 20;
const MAX_ATTEMPTS = 5;

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(
    private readonly notifications: NotificationsRepository,
    private readonly sms: SmsProvider,
  ) {}

  /** Saves an SMS to be sent. Runs in the transaction that changed the order. */
  async queue(type: NotificationType, orderId: string, executor: Executor) {
    const { farmerPhone, ...order } = await this.notifications.findMessageData(
      orderId,
      executor,
    );
    await this.notifications.create(
      { orderId, type, phone: farmerPhone, body: buildMessage(type, order) },
      executor,
    );
  }

  /** Sends the messages that are due. Called by the job every few seconds. */
  async sendDue(): Promise<void> {
    const messages = await this.notifications.claimDue(BATCH);
    await Promise.all(messages.map((message) => this.send(message)));
  }

  async findPage(sellerId: string, page: number, limit: number) {
    const result = await this.notifications.findPage(sellerId, page, limit);
    return { ...result, page, limit };
  }

  private async send({ id, phone, body, attempts }: Notification) {
    let result;
    try {
      result = await this.sms.send(phone, body);
    } catch (error) {
      const lastError = error instanceof Error ? error.message : String(error);
      const status = attempts >= MAX_ATTEMPTS ? 'failed' : 'queued';
      this.logger.warn(`SMS ${id}, attempt ${attempts}: ${lastError}`);
      await this.notifications.update(id, { status, lastError });
      return;
    }
    await this.notifications.update(id, {
      status: result.real ? 'sent' : 'simulated',
      providerId: result.providerId,
      lastError: null,
      sentAt: new Date(),
    });
  }
}
