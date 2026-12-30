import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { isUniqueViolation } from '../../common/db-errors';
import type { Seller } from '../../database/schema';
import { SellersRepository } from '../sellers/sellers.repository';
import type { LoginDto, RegisterDto } from './dto/auth.dto';

const BCRYPT_ROUNDS = 12;

/** A seller without the password hash; the only shape allowed in responses. */
export type SafeSeller = Omit<Seller, 'passwordHash'>;

function toSafeSeller(seller: Seller): SafeSeller {
  const { id, name, phone, active, createdAt } = seller;
  return { id, name, phone, active, createdAt };
}

@Injectable()
export class AuthService {
  constructor(
    private readonly sellers: SellersRepository,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);
    try {
      const seller = await this.sellers.create({
        name: dto.name,
        phone: dto.phone,
        passwordHash,
      });
      return this.session(seller);
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('This phone number is already registered');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    const seller = await this.sellers.findByPhone(dto.phone);
    // Same message for every failure, so callers cannot probe for accounts.
    if (
      !seller?.active ||
      !(await bcrypt.compare(dto.password, seller.passwordHash))
    ) {
      throw new UnauthorizedException('Wrong phone number or password');
    }
    return this.session(seller);
  }

  /**
   * Turns a token into the current seller. The database is checked on every
   * request so that deactivating a seller takes effect immediately.
   */
  async authenticate(token: string): Promise<SafeSeller> {
    let sellerId: string;
    try {
      const payload = await this.jwt.verifyAsync<{ sub: string }>(token);
      sellerId = payload.sub;
    } catch {
      throw new UnauthorizedException('Invalid or expired access token');
    }
    const seller = await this.sellers.findById(sellerId);
    if (!seller?.active) {
      throw new UnauthorizedException('Account is not active');
    }
    return toSafeSeller(seller);
  }

  private async session(seller: Seller) {
    return {
      accessToken: await this.jwt.signAsync({ sub: seller.id }),
      seller: toSafeSeller(seller),
    };
  }
}
