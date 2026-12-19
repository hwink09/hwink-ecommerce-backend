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
  ValidateBy,
  ValidateIf,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';
import { SortBy } from '../../../shared/types/sort-by.enum';
import { isProductDecimal } from '../../../shared/utils/product-price.util';
import {
  toQueryBoolean,
  toQueryInteger,
  toQueryNumber,
  toQueryString,
} from '../../../shared/utils/query-transform.util';

function IsProductDecimal() {
  return ValidateBy({
    name: 'isProductDecimal',
    validator: { validate: isProductDecimal },
  });
}

// Dữ liệu tìm kiếm, lọc, sắp xếp và phân trang sản phẩm.
export class SearchProductDto {
  @ApiPropertyOptional({ example: 'iPhone' })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryString)
  @IsString()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  query?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(2147483647, VALIDATION_LIMITS.max)
  page?: number = 1;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(100, VALIDATION_LIMITS.max)
  limit?: number = 20;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryString)
  @IsUUID()
  categoryId?: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryNumber)
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  minPrice?: number;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryNumber)
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  maxPrice?: number;

  @ApiPropertyOptional({
    description:
      'Chỉ Admin được lọc theo trạng thái. API công khai luôn trả sản phẩm đang hoạt động.',
  })
  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryBoolean)
  @IsBoolean()
  isActive?: boolean;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryString)
  @IsEnum(SortBy)
  sortBy?: SortBy = SortBy.RELEVANCE;
}
