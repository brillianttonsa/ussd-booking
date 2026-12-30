import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { SafeSeller } from '../auth/auth.service';
import { CurrentSeller, SellerAuthGuard } from '../auth/seller-auth.guard';
import { ListOrdersDto } from './dto/list-orders.dto';
import { OrdersService } from './orders.service';

/** The seller's side of orders. Farmers place orders through USSD only. */
@ApiTags('Orders')
@ApiBearerAuth()
@UseGuards(SellerAuthGuard)
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'List orders of my shops, newest first' })
  findPage(@CurrentSeller() seller: SafeSeller, @Query() query: ListOrdersDto) {
    return this.orders.findPage({ sellerId: seller.id }, query);
  }

  @Get(':orderId')
  @ApiOperation({ summary: 'Show one order' })
  findOne(
    @CurrentSeller() seller: SafeSeller,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.orders.findOne({ sellerId: seller.id }, orderId);
  }

  @Post(':orderId/collect')
  @HttpCode(200)
  @ApiOperation({ summary: 'Mark as collected by the farmer' })
  @ApiConflictResponse({ description: 'Order is no longer pending' })
  collect(
    @CurrentSeller() seller: SafeSeller,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.orders.collect({ sellerId: seller.id }, orderId);
  }

  @Post(':orderId/cancel')
  @HttpCode(200)
  @ApiOperation({ summary: 'Cancel and return the bags to stock' })
  @ApiConflictResponse({ description: 'Order is no longer pending' })
  cancel(
    @CurrentSeller() seller: SafeSeller,
    @Param('orderId', ParseUUIDPipe) orderId: string,
  ) {
    return this.orders.cancel({ sellerId: seller.id }, orderId);
  }
}
