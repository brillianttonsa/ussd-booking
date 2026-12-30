import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerModule } from '@nestjs/throttler';
import { DatabaseModule } from './database/database.module';
import { AuthModule } from './modules/auth/auth.module';
import { HealthModule } from './modules/health/health.module';
import { LocationsModule } from './modules/locations/locations.module';
import { NotificationsModule } from './modules/notifications/notifications.module';
import { OrdersModule } from './modules/orders/orders.module';
import { ProductsModule } from './modules/products/products.module';
import { ReportsModule } from './modules/reports/reports.module';
import { ShopsModule } from './modules/shops/shops.module';
import { UssdModule } from './modules/ussd/ussd.module';

@Module({
  imports: [
    DatabaseModule,
    ScheduleModule.forRoot(),
    // Applied to register and login only: 10 attempts per minute per IP.
    ThrottlerModule.forRoot([{ ttl: 60_000, limit: 10 }]),
    HealthModule,
    AuthModule,
    LocationsModule,
    ShopsModule,
    ProductsModule,
    OrdersModule,
    NotificationsModule,
    ReportsModule,
    UssdModule,
  ],
})
export class AppModule {}
