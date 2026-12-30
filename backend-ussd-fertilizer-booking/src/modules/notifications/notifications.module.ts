import { Module } from '@nestjs/common';
import { env } from '../../config/env';
import { AuthModule } from '../auth/auth.module';
import { NotificationsController } from './notifications.controller';
import { NotificationsJob } from './notifications.job';
import { NotificationsRepository } from './notifications.repository';
import { NotificationsService } from './notifications.service';
import {
  AfricasTalkingSmsProvider,
  LogSmsProvider,
  SmsProvider,
} from './sms.provider';

@Module({
  imports: [AuthModule],
  controllers: [NotificationsController],
  providers: [
    NotificationsService,
    NotificationsRepository,
    NotificationsJob,
    {
      provide: SmsProvider,
      useFactory: () =>
        env.sms.provider === 'africastalking'
          ? new AfricasTalkingSmsProvider(env.sms)
          : new LogSmsProvider(!env.isProduction),
    },
  ],
  exports: [NotificationsService],
})
export class NotificationsModule {}
