import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  IfDefined,
  IsProductDecimal,
  RawInput,
} from '../../../core/decorators/validation.decorator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

// Giá trị tùy chọn: Đen, Trắng, 128GB.
class CreateProductOptionValueDto {
  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  value: string;

  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  label: string;

  @ApiPropertyOptional({
    type: Number,
    nullable: true,
    minimum: -1_000_000_000,
    maximum: 1_000_000_000,
  })
  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(-1_000_000_000, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  priceModifier?: number | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000, VALIDATION_LIMITS.max)
  displayOrder?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown> | null;
}

// Tùy chọn sản phẩm: màu sắc, kích thước, dung lượng.
export class CreateProductOptionDto {
  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  name: string;

  @RawInput(true)
  @IfDefined()
  @IsString()
  @IsNotEmpty()
  @MaxLength(50, VALIDATION_LIMITS.maxLength)
  type?: string;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000, VALIDATION_LIMITS.max)
  displayOrder?: number;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(1_001, VALIDATION_LIMITS.arrayMaxSize)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductOptionValueDto)
  values: CreateProductOptionValueDto[];
}

// Tham chiếu tùy chọn của biến thể.
class VariantOptionRefDto {
  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  option: string;

  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  value: string;
}

// Biến thể sản phẩm.
export class CreateProductVariantDto {
  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  sku: string;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  price?: number | null;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  compareAtPrice?: number | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000, VALIDATION_LIMITS.max)
  stockQuantity?: number;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  weight?: number | null;

  @RawInput(true)
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  slug?: string | null;

  @RawInput(true)
  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  @MaxLength(1024, VALIDATION_LIMITS.maxLength)
  imageUrl?: string | null;

  @RawInput()
  @IfDefined()
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(1_001, VALIDATION_LIMITS.arrayMaxSize)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => VariantOptionRefDto)
  optionValues: VariantOptionRefDto[];
}

// Thuộc tính và thông số kỹ thuật sản phẩm.
export class CreateProductAttributeDto {
  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  key: string;

  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  value: string;

  @RawInput(true)
  @IsOptional()
  @IsString()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  group?: string | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000, VALIDATION_LIMITS.max)
  displayOrder?: number;

  @RawInput()
  @IfDefined()
  @IsBoolean()
  isFilterable?: boolean;
}

// Tạo sản phẩm đơn giản hoặc sản phẩm có biến thể.
export class CreateProductDto {
  @RawInput(true)
  @IsUUID()
  categoryId: string;

  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  name: string;

  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  slug: string;

  @RawInput()
  @IsOptional()
  @IsString()
  shortDescription?: string | null;

  @RawInput()
  @IsOptional()
  @IsString()
  description?: string | null;

  @RawInput()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  price: number;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000_000, VALIDATION_LIMITS.max)
  compareAtPrice?: number | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @Max(1_000_000, VALIDATION_LIMITS.max)
  stockQuantity?: number;

  @RawInput(true)
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  sku: string;

  @RawInput()
  @IfDefined()
  @IsBoolean()
  isActive?: boolean;

  @RawInput()
  @IfDefined()
  @IsBoolean()
  isFeatured?: boolean;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  weight?: number | null;

  @IfDefined()
  @IsArray()
  @ArrayMaxSize(1_001, VALIDATION_LIMITS.arrayMaxSize)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductOptionDto)
  options?: CreateProductOptionDto[];

  @IfDefined()
  @IsArray()
  @ArrayMaxSize(1_001, VALIDATION_LIMITS.arrayMaxSize)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants?: CreateProductVariantDto[];

  @IfDefined()
  @IsArray()
  @ArrayMaxSize(1_001, VALIDATION_LIMITS.arrayMaxSize)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductAttributeDto)
  attributes?: CreateProductAttributeDto[];
}
