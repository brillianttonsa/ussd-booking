import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsInt, IsString, Length, Max, Min } from 'class-validator';
import { Trim } from '../../../common/trim';

const MAX_BAGS = 100_000;

export class CreateProductDto {
  @ApiProperty({
    example: 'UREA 50kg',
    maxLength: 40,
    description: 'Fertilizer name with its bag size',
  })
  @Trim()
  @IsString()
  @Length(2, 40)
  name: string;

  @ApiProperty({ example: 20, description: 'Bags free to order' })
  @IsInt()
  @Min(0)
  @Max(MAX_BAGS)
  quantity: number;

  @ApiProperty({ example: 72000, description: 'Price of one bag in TZS' })
  @IsInt()
  @Min(1)
  @Max(10_000_000)
  priceTzs: number;
}

export class UpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {}

export class RestockDto {
  @ApiProperty({ example: 10, description: 'New bags to add to the stock' })
  @IsInt()
  @Min(1)
  @Max(MAX_BAGS)
  quantity: number;
}
