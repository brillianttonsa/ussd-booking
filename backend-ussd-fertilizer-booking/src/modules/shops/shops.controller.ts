import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { SafeSeller } from '../auth/auth.service';
import { CurrentSeller, SellerAuthGuard } from '../auth/seller-auth.guard';
import { CreateShopDto, UpdateShopDto } from './dto/shop.dto';
import { ShopsService } from './shops.service';

@ApiTags('Shops')
@ApiBearerAuth()
@UseGuards(SellerAuthGuard)
@Controller('shops')
export class ShopsController {
  constructor(private readonly shops: ShopsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a shop' })
  create(@CurrentSeller() seller: SafeSeller, @Body() dto: CreateShopDto) {
    return this.shops.create(seller.id, dto);
  }

  @Get()
  @ApiOperation({ summary: 'List my shops' })
  findAll(@CurrentSeller() seller: SafeSeller) {
    return this.shops.findAll(seller.id);
  }

  @Get(':shopId')
  @ApiOperation({ summary: 'Show one of my shops' })
  findOne(
    @CurrentSeller() seller: SafeSeller,
    @Param('shopId', ParseUUIDPipe) shopId: string,
  ) {
    return this.shops.findOwned(seller.id, shopId);
  }

  @Patch(':shopId')
  @ApiOperation({ summary: 'Change the name or location of a shop' })
  update(
    @CurrentSeller() seller: SafeSeller,
    @Param('shopId', ParseUUIDPipe) shopId: string,
    @Body() dto: UpdateShopDto,
  ) {
    return this.shops.update(seller.id, shopId, dto);
  }
}
