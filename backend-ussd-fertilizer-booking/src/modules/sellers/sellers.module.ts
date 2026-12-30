import { Module } from '@nestjs/common';
import { SellersRepository } from './sellers.repository';

/** Seller data access. Registration and login live in the auth module. */
@Module({
  providers: [SellersRepository],
  exports: [SellersRepository],
})
export class SellersModule {}
