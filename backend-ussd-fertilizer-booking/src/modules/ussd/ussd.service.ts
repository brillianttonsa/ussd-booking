import { Inject, Injectable, Logger } from '@nestjs/common';
import { Interval } from '@nestjs/schedule';
import { normalizePhone } from '../../common/phone';
import { DB } from '../../database/database.module';
import type { Database } from '../../database/database.module';
import type { UssdCallbackDto } from './dto/ussd-callback.dto';
import { UssdSessionsRepository } from './ussd-sessions.repository';
import { UssdMenu } from './ussd.menu';
import type { UssdReply } from './ussd.types';

/** Longer than any operator keeps a USSD call open. */
const SESSION_MS = 5 * 60_000;

/** CON keeps the call open for another answer; END closes it. */
function format(reply: UssdReply): string {
  return `${reply.end ? 'END' : 'CON'} ${reply.text}`;
}

/**
 * Connects the gateway protocol to the menu. The gateway sends every answer so
 * far joined with "*" ("1*2*5"), and may send the same request twice.
 */
@Injectable()
export class UssdService {
  private readonly logger = new Logger(UssdService.name);

  constructor(
    @Inject(DB) private readonly db: Database,
    private readonly sessions: UssdSessionsRepository,
    private readonly menu: UssdMenu,
  ) {}

  async handle(request: UssdCallbackDto): Promise<string> {
    const phone = normalizePhone(request.phoneNumber);
    if (!phone) return 'END Samahani, namba hii haitumiki.';
    try {
      return await this.process(request.sessionId, phone, request.text);
    } catch (error) {
      // The farmer must always get a readable answer, never a JSON error.
      this.logger.error('USSD request failed', error);
      return 'END Samahani, kuna hitilafu. Tafadhali piga tena.';
    }
  }

  /**
   * One transaction per key press. The locked session row makes duplicate
   * requests wait, then receive the saved answer - so a gateway retry of
   * "confirm" can never create a second order.
   */
  private process(id: string, phone: string, text: string): Promise<string> {
    return this.db.transaction(async (tx) => {
      const expiresAt = new Date(Date.now() + SESSION_MS);
      if (text === '') {
        await this.sessions.createIfMissing(
          id,
          phone,
          this.menu.newState(),
          expiresAt,
          tx,
        );
      }

      const session = await this.sessions.findForUpdate(id, tx);
      if (
        !session ||
        session.phone !== phone ||
        session.expiresAt.getTime() <= Date.now()
      ) {
        return 'END Muda umeisha. Tafadhali piga tena.';
      }
      if (session.lastText === text) return session.lastReply!;
      if (session.ended) return 'END Tafadhali piga tena.';

      const { state } = session;
      const reply =
        session.lastText === null
          ? this.menu.render(state)
          : await this.menu.answer(
              state,
              this.latestInput(session.lastText, text),
              { phone, tx },
            );

      const lastReply = format(reply);
      await this.sessions.update(
        id,
        { state, lastText: text, lastReply, ended: reply.end, expiresAt },
        tx,
      );
      return lastReply;
    });
  }

  /** "1*2" followed by "1*2*Asha" gives "Asha". */
  private latestInput(previous: string, text: string): string {
    if (previous === '') return text;
    return text.startsWith(`${previous}*`)
      ? text.slice(previous.length + 1)
      : text.slice(text.lastIndexOf('*') + 1);
  }

  /** Removes finished calls, including the farmer's name and phone in them. */
  @Interval(5 * 60_000)
  async cleanUp() {
    try {
      await this.sessions.deleteExpired(new Date());
    } catch (error) {
      this.logger.error('Could not delete old sessions; will retry', error);
    }
  }
}
