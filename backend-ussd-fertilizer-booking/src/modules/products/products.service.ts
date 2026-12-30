import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { isUniqueViolation } from '../../common/db-errors';
import { ShopsService } from '../shops/shops.service';
import type { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { ProductsRepository } from './products.repository';

/** Product and stock management. Every method first checks shop ownership. */
@Injectable()
export class ProductsService {
  constructor(
    private readonly products: ProductsRepository,
    private readonly shops: ShopsService,
  ) {}

  async create(sellerId: string, shopId: string, dto: CreateProductDto) {
    await this.shops.findOwned(sellerId, shopId);
    return this.rejectDuplicateName(() => this.products.create(shopId, dto));
  }

  async findAll(sellerId: string, shopId: string) {
    await this.shops.findOwned(sellerId, shopId);
    return this.products.findAll(shopId);
  }

  async update(
    sellerId: string,
    shopId: string,
    productId: string,
    dto: UpdateProductDto,
  ) {
    await this.shops.findOwned(sellerId, shopId);
    if (Object.values(dto).every((value) => value === undefined)) {
      throw new BadRequestException('Send name, quantity or priceTzs');
    }
    const product = await this.rejectDuplicateName(() =>
      this.products.update(shopId, productId, dto),
    );
    if (!product) throw new NotFoundException('Product not found');
    return product;
  }

  /**
   * Adds delivered bags to whatever is in stock right now. Safer than setting
   * an absolute quantity, because farmers may be ordering at the same moment.
   */
  async restock(
    sellerId: string,
    shopId: string,
    productId: string,
    quantity: number,
  ) {
    await this.shops.findOwned(sellerId, shopId);
    if (!(await this.products.belongsToShop(shopId, productId))) {
      throw new NotFoundException('Product not found');
    }
    return this.products.addStock(productId, quantity);
  }

  private async rejectDuplicateName<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error)) {
        throw new ConflictException('This shop already has that product');
      }
      throw error;
    }
  }
}
