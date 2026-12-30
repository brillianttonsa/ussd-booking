import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { createHash, timingSafeEqual } from 'node:crypto';
import { env } from '../../config/env';

const sha256 = (value: string) => createHash('sha256').update(value).digest();

/**
 * Only the gateway knows the secret `?key=` in the callback URL. Without this
 * check anyone could pretend to be any phone number.
 */
@Injectable()
export class UssdKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    if (!env.ussdCallbackKey) return true; // allowed in development only
    const { key } = context.switchToHttp().getRequest<Request>().query;
    if (
      typeof key !== 'string' ||
      !timingSafeEqual(sha256(key), sha256(env.ussdCallbackKey))
    ) {
      throw new UnauthorizedException('Invalid callback key');
    }
    return true;
  }
}
