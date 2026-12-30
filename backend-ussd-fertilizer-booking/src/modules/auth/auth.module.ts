import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { env } from '../../config/env';
import { SellersModule } from '../sellers/sellers.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SellerAuthGuard } from './seller-auth.guard';

@Module({
  imports: [
    SellersModule,
    JwtModule.register({
      secret: env.jwtSecret,
      signOptions: { expiresIn: '8h' },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, SellerAuthGuard],
  // AuthService is exported because SellerAuthGuard needs it in other modules.
  exports: [AuthService, SellerAuthGuard],
})
export class AuthModule {}
