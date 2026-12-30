import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../../common/db-errors';
import { LocationsRepository } from '../locations/locations.repository';
import type { CreateShopDto, UpdateShopDto } from './dto/shop.dto';
import { ShopsRepository } from './shops.repository';

@Injectable()
export class ShopsService {
  constructor(
    private readonly shops: ShopsRepository,
    private readonly locations: LocationsRepository,
  ) {}

  async create(sellerId: string, dto: CreateShopDto) {
    await this.requireLocation(dto.locationId);
    const id = await this.rejectDuplicateName(() =>
      this.shops.create({ ...dto, sellerId }),
    );
    return this.findOwned(sellerId, id);
  }

  findAll(sellerId: string) {
    return this.shops.findAll(sellerId);
  }

  /**
   * Returns the shop only if this seller owns it. Someone else's shop gives the
   * same 404 as a missing one, so ids cannot be probed.
   */
  async findOwned(sellerId: string, shopId: string) {
    const shop = await this.shops.findOne(sellerId, shopId);
    if (!shop) throw new NotFoundException('Shop not found');
    return shop;
  }

  async update(sellerId: string, shopId: string, dto: UpdateShopDto) {
    await this.findOwned(sellerId, shopId);
    if (dto.name === undefined && dto.locationId === undefined) {
      throw new BadRequestException('Send name or locationId to change');
    }
    if (dto.locationId !== undefined) {
      await this.requireLocation(dto.locationId);
    }
    await this.rejectDuplicateName(() =>
      this.shops.update(sellerId, shopId, dto),
    );
    return this.findOwned(sellerId, shopId);
  }

  private async requireLocation(id: number) {
    if (!(await this.locations.exists(id))) {
      throw new BadRequestException('Unknown locationId');
    }
  }

  private async rejectDuplicateName<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('You already have a shop with this name');
      }
      throw error;
    }
  }
}
