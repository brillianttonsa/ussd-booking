import { Module } from '@nestjs/common';
import { OrdersModule } from '../orders/orders.module';
import { CatalogRepository } from './catalog.repository';
import { UssdSessionsRepository } from './ussd-sessions.repository';
import { UssdController } from './ussd.controller';
import { UssdMenu } from './ussd.menu';
import { UssdService } from './ussd.service';

@Module({
  imports: [OrdersModule],
  controllers: [UssdController],
  providers: [UssdService, UssdMenu, UssdSessionsRepository, CatalogRepository],
})
export class UssdModule {}
