import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsInt, IsPositive, IsString, Length, Max } from 'class-validator';
import { Trim } from '../../../common/trim';

export class CreateShopDto {
  // Kept short because it must fit on a USSD screen.
  @ApiProperty({ example: 'Neema Agro', maxLength: 40 })
  @Trim()
  @IsString()
  @Length(2, 40)
  name: string;

  @ApiProperty({ example: 2, description: 'An id from GET /api/locations' })
  @IsInt()
  @IsPositive()
  @Max(2147483647)
  locationId: number;
}

export class UpdateShopDto extends PartialType(CreateShopDto, {
  skipNullProperties: false,
}) {}
