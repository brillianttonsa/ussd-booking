import {
  Body,
  Controller,
  Get,
  HttpCode,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { SafeSeller } from './auth.service';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';
import { CurrentSeller, SellerAuthGuard } from './seller-auth.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @ApiOperation({ summary: 'Create a seller account and sign in' })
  @ApiConflictResponse({ description: 'Phone number already registered' })
  register(@Body() dto: RegisterDto) {
    return this.auth.register(dto);
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard) // slows down password guessing
  @ApiOperation({ summary: 'Sign in with phone number and password' })
  @ApiUnauthorizedResponse({ description: 'Wrong phone number or password' })
  login(@Body() dto: LoginDto) {
    return this.auth.login(dto);
  }

  @Get('me')
  @ApiBearerAuth()
  @UseGuards(SellerAuthGuard)
  @ApiOperation({ summary: 'Show the signed-in seller' })
  me(@CurrentSeller() seller: SafeSeller) {
    return seller;
  }
}
