import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PageDto } from '../../common/page.dto';
import type { SafeSeller } from '../auth/auth.service';
import { CurrentSeller, SellerAuthGuard } from '../auth/seller-auth.guard';
import { NotificationsService } from './notifications.service';

@ApiTags('Notifications')
@ApiBearerAuth()
@UseGuards(SellerAuthGuard)
@Controller('notifications')
export class NotificationsController {
  constructor(private readonly notifications: NotificationsService) {}

  @Get()
  @ApiOperation({ summary: 'SMS messages sent to my farmers, newest first' })
  findPage(@CurrentSeller() seller: SafeSeller, @Query() query: PageDto) {
    return this.notifications.findPage(seller.id, query.page, query.limit);
  }
}
