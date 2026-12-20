import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  IfDefined,
  IsProductDecimal,
} from '../../../core/decorators/validation.decorator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';
import { SortBy } from '../../../shared/types/sort-by.enum';
import {
  toQueryBoolean,
  toQueryInteger,
  toQueryNumber,
  toQueryString,
} from '../../../shared/utils/query-transform.util';

export class SearchProductDto {
  @IfDefined()
  @Transform(toQueryString)
  @IsString()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  query?: string;

  @ApiPropertyOptional({ default: 1 })
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(10_000, VALIDATION_LIMITS.max)
  page: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(100, VALIDATION_LIMITS.max)
  limit: number = 20;

  @IfDefined()
  @Transform(toQueryString)
  @IsUUID()
  categoryId?: string;

  @IfDefined()
  @Transform(toQueryNumber)
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  minPrice?: number;

  @IfDefined()
  @Transform(toQueryNumber)
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  maxPrice?: number;

  @ApiPropertyOptional({
    description: 'Chỉ quản trị viên được lọc theo trạng thái.',
  })
  @IfDefined()
  @Transform(toQueryBoolean)
  @IsBoolean()
  isActive?: boolean;

  @ApiPropertyOptional({ enum: SortBy, default: SortBy.RELEVANCE })
  @Transform(toQueryString)
  @IsEnum(SortBy)
  sortBy: SortBy = SortBy.RELEVANCE;
}
