import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';
import { SortBy } from '../../../shared/types/sort-by.enum';

const toBoolean = ({ value }: { value: unknown }): unknown => {
  if (value === 'true' || value === true) return true;
  if (value === 'false' || value === false) return false;

  return value;
};

const toNumber = ({ value }: { value: unknown }): unknown => {
  if (typeof value === 'string' && value.trim() !== '') {
    return Number(value);
  }

  return value;
};

// Dữ liệu tìm kiếm, lọc, sắp xếp và phân trang sản phẩm.
export class SearchProductDto {
  @IsOptional()
  @IsString()
  query?: string;

  @IsOptional()
  @Transform(toNumber)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  page?: number = 1;

  @IsOptional()
  @Transform(toNumber)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(100, VALIDATION_LIMITS.max)
  limit?: number = 20;

  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  minPrice?: number;

  @IsOptional()
  @Transform(toNumber)
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  maxPrice?: number;

  @IsOptional()
  @Transform(toBoolean)
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsEnum(SortBy)
  sortBy?: SortBy = SortBy.RELEVANCE;
}
