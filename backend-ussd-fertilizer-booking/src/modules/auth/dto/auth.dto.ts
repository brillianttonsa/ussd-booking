import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length, MaxLength } from 'class-validator';
import { IsTanzanianPhone } from '../../../common/phone';
import { Trim } from '../../../common/trim';

export class RegisterDto {
  @ApiProperty({ example: 'Neema Lema' })
  @Trim()
  @IsString()
  @Length(2, 80)
  name: string;

  @ApiProperty({ example: '0712000003' })
  @IsTanzanianPhone()
  phone: string;

  // bcrypt ignores everything after 72 bytes, so longer passwords are refused.
  @ApiProperty({ example: 'Mbolea123!', minLength: 8, maxLength: 72 })
  @IsString()
  @Length(8, 72)
  password: string;
}

export class LoginDto {
  @ApiProperty({ example: '0712000001' })
  @IsTanzanianPhone()
  phone: string;

  @ApiProperty({ example: 'Mbolea123!' })
  @IsString()
  @MaxLength(72)
  password: string;
}
