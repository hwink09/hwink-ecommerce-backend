import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, Max, Min } from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';
import { toQueryInteger } from '../../../shared/utils/query-transform.util';

export class ProductListQueryDto {
  @ApiPropertyOptional({ default: 8, minimum: 1, maximum: 20 })
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(20, VALIDATION_LIMITS.max)
  limit?: number = 8;
}
