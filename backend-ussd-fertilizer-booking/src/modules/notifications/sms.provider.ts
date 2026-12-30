import { Logger } from '@nestjs/common';

export interface SmsResult {
  /** false in test mode, where nothing leaves the server. */
  real: boolean;
  providerId: string | null;
}

/**
 * Sends one SMS, or throws an error explaining why it could not.
 * To use another company, write one more class like the two below.
 */
export abstract class SmsProvider {
  abstract send(phone: string, body: string): Promise<SmsResult>;
}

/** Test mode: writes the message to the log instead of sending it. */
export class LogSmsProvider extends SmsProvider {
  private readonly logger = new Logger('SMS test mode');

  /** `showText` is off in production, to keep personal data out of the logs. */
  constructor(private readonly showText: boolean) {
    super();
  }

  send(phone: string, body: string): Promise<SmsResult> {
    if (this.showText) this.logger.log(`${phone}: ${body}`);
    return Promise.resolve({ real: false, providerId: null });
  }
}

export interface AfricasTalkingSettings {
  username: string;
  apiKey: string;
  senderId: string | null;
}

interface AfricasTalkingResponse {
  SMSMessageData?: {
    Message?: string;
    Recipients?: { statusCode: number; status: string; messageId: string }[];
  };
}

/** https://developers.africastalking.com/docs/sms/sending/bulk */
export class AfricasTalkingSmsProvider extends SmsProvider {
  constructor(private readonly settings: AfricasTalkingSettings) {
    super();
  }

  async send(phone: string, body: string): Promise<SmsResult> {
    const { username, apiKey, senderId } = this.settings;
    const host = username === 'sandbox' ? 'api.sandbox' : 'api';
    const form = new URLSearchParams({ username, to: phone, message: body });
    if (senderId) form.set('from', senderId);

    const response = await fetch(
      `https://${host}.africastalking.com/version1/messaging`,
      {
        method: 'POST',
        headers: { apiKey, Accept: 'application/json' },
        body: form,
        signal: AbortSignal.timeout(15_000),
      },
    );
    if (!response.ok) {
      // For example 401 when the API key is wrong.
      throw new Error(`SMS provider answered ${response.status}`);
    }
    const data = (await response.json()) as AfricasTalkingResponse;
    const recipient = data.SMSMessageData?.Recipients?.[0];
    // 100 processed, 101 sent, 102 queued. Everything else is a refusal.
    if (!recipient || ![100, 101, 102].includes(recipient.statusCode)) {
      throw new Error(
        recipient?.status ?? data.SMSMessageData?.Message ?? 'Unknown answer',
      );
    }
    return { real: true, providerId: recipient.messageId };
  }
}
