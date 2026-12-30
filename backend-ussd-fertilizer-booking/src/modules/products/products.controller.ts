import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { SafeSeller } from '../auth/auth.service';
import { CurrentSeller, SellerAuthGuard } from '../auth/seller-auth.guard';
import {
  CreateProductDto,
  RestockDto,
  UpdateProductDto,
} from './dto/product.dto';
import { ProductsService } from './products.service';

@ApiTags('Products')
@ApiBearerAuth()
@UseGuards(SellerAuthGuard)
@Controller('shops/:shopId/products')
export class ProductsController {
  constructor(private readonly products: ProductsService) {}

  @Post()
  @ApiOperation({ summary: 'Add a fertilizer to my shop' })
  create(
    @CurrentSeller() seller: SafeSeller,
    @Param('shopId', ParseUUIDPipe) shopId: string,
    @Body() dto: CreateProductDto,
  ) {
    return this.products.create(seller.id, shopId, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List the products and stock of my shop' })
  findAll(
    @CurrentSeller() seller: SafeSeller,
    @Param('shopId', ParseUUIDPipe) shopId: string,
  ) {
    return this.products.findAll(seller.id, shopId);
  }

  @Patch(':productId')
  @ApiOperation({
    summary: 'Correct the name, price or quantity',
    description:
      'quantity replaces the current value. Set it to 0 to hide the product ' +
      'from farmers. Use restock when new bags arrive.',
  })
  update(
    @CurrentSeller() seller: SafeSeller,
    @Param('shopId', ParseUUIDPipe) shopId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: UpdateProductDto,
  ) {
    return this.products.update(seller.id, shopId, productId, dto);
  }

  @Post(':productId/restock')
  @HttpCode(200)
  @ApiOperation({ summary: 'Add newly delivered bags to the stock' })
  restock(
    @CurrentSeller() seller: SafeSeller,
    @Param('shopId', ParseUUIDPipe) shopId: string,
    @Param('productId', ParseUUIDPipe) productId: string,
    @Body() dto: RestockDto,
  ) {
    return this.products.restock(seller.id, shopId, productId, dto.quantity);
  }
}
