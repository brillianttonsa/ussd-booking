import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { ReportsController } from './reports.controller';
import { ReportsRepository } from './reports.repository';

@Module({
  imports: [AuthModule],
  controllers: [ReportsController],
  providers: [ReportsRepository],
})
export class ReportsModule {}
