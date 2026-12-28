import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  IfDefined,
  RawInput,
} from '../../../core/decorators/validation.decorator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

// Ảnh của sản phẩm hoặc của một biến thể.
export class CreateProductImageDto {
  @RawInput(true)
  @IsUUID()
  productId: string;

  // Lưu key tương đối trong Storage, không lưu public URL vào DB.
  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(1024, VALIDATION_LIMITS.maxLength)
  imageKey: string;

  @RawInput(true)
  @IsOptional()
  @IsString()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  altText?: string | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000, VALIDATION_LIMITS.max)
  displayOrder?: number;

  @RawInput()
  @IfDefined()
  @IsBoolean()
  isPrimary?: boolean;

  @RawInput(true)
  @IsOptional()
  @IsUUID()
  variantId?: string | null;
}
