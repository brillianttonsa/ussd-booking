import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { PageDto } from '../../../common/page.dto';
import { Trim } from '../../../common/trim';
import { orderStatus } from '../../../database/schema';
import type { OrderStatus } from '../../../database/schema';

export class ListOrdersDto extends PageDto {
  @ApiPropertyOptional({ enum: orderStatus.enumValues })
  @IsOptional()
  @IsIn(orderStatus.enumValues)
  status?: OrderStatus;

  @ApiPropertyOptional({ description: 'Only orders of this shop' })
  @IsOptional()
  @IsUUID()
  shopId?: string;

  @ApiPropertyOptional({
    example: 'MK-7F3K2Q',
    description: 'Part of the reference, farmer name or farmer phone',
  })
  @IsOptional()
  @Trim()
  @IsString()
  @MaxLength(40)
  search?: string;
}
