import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';
import {
  toQueryInteger,
  toQueryString,
} from '../../../shared/utils/query-transform.util';

export class SuggestProductDto {
  @Transform(toQueryString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  query: string;

  @ApiPropertyOptional({ default: 5, minimum: 1, maximum: 10 })
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(10, VALIDATION_LIMITS.max)
  size: number = 5;
}
