import {
  CanActivate,
  createParamDecorator,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { Request } from 'express';
import { AuthService, SafeSeller } from './auth.service';

type AuthenticatedRequest = Request & { seller: SafeSeller };

/** Requires `Authorization: Bearer <token>` and loads the seller. */
@Injectable()
export class SellerAuthGuard implements CanActivate {
  constructor(private readonly auth: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Bearer token required');
    }
    request.seller = await this.auth.authenticate(header.slice(7));
    return true;
  }
}

/** Controller parameter: the seller loaded by SellerAuthGuard. */
export const CurrentSeller = createParamDecorator(
  (_: unknown, context: ExecutionContext) =>
    context.switchToHttp().getRequest<AuthenticatedRequest>().seller,
);
