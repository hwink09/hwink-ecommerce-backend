import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';
import {
  toQueryInteger,
  toQueryString,
} from '../../../shared/utils/query-transform.util';

// Dữ liệu tìm kiếm gợi ý sản phẩm theo từ khóa.
export class SuggestProductDto {
  @ApiProperty({ example: 'iPhone' })
  @Transform(toQueryString)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  query: string;

  @ValidateIf((_, value) => value !== undefined)
  @Transform(toQueryInteger)
  @IsInt()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(10, VALIDATION_LIMITS.max)
  size?: number = 5;
}
