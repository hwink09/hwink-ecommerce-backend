import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

// Dữ liệu tìm kiếm gợi ý sản phẩm theo từ khóa.
export class SuggestProductDto {
  @IsString()
  @IsNotEmpty()
  query: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' && value.trim() !== '' ? Number(value) : value,
  )
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(10, VALIDATION_LIMITS.max)
  size?: number = 5;
}
