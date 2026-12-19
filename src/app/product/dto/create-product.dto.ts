import { Transform, Type } from 'class-transformer';
import {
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
  ValidateBy,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

import { isProductDecimal } from '../../../shared/utils/product-price.util';

const POSTGRES_INT_MAX = 2_147_483_647;

// Lấy giá trị gốc trước khi class-transformer ép kiểu ngầm.
function RawInput(trim = false) {
  return Transform(
    ({ obj, key }: { obj: Record<string, unknown>; key: string }) => {
      const value = obj[key];
      return trim && typeof value === 'string' ? value.trim() : value;
    },
    { toClassOnly: true },
  );
}

function IfDefined() {
  return ValidateIf((_, value: unknown) => value !== undefined);
}

function IsProductDecimal() {
  return ValidateBy({
    name: 'isProductDecimal',
    validator: { validate: isProductDecimal },
  });
}

// Giá trị của tùy chọn sản phẩm, ví dụ: Đen, Trắng, 128GB.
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

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  priceModifier?: number | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Max(POSTGRES_INT_MAX, VALIDATION_LIMITS.max)
  @Min(0, VALIDATION_LIMITS.min)
  displayOrder?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown> | null;
}

// Tùy chọn sản phẩm dùng để tạo biến thể, ví dụ: màu sắc, kích thước.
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
  @Max(POSTGRES_INT_MAX, VALIDATION_LIMITS.max)
  @Min(0, VALIDATION_LIMITS.min)
  displayOrder?: number;

  @IsArray()
  @ArrayNotEmpty()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductOptionValueDto)
  values: CreateProductOptionValueDto[];
}

// Tham chiếu đến tùy chọn và giá trị tương ứng của biến thể.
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

// Biến thể sản phẩm với SKU, giá bán và tồn kho riêng.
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
  price?: number | null;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  compareAtPrice?: number | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Max(POSTGRES_INT_MAX, VALIDATION_LIMITS.max)
  @Min(0, VALIDATION_LIMITS.min)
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
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => VariantOptionRefDto)
  optionValues: VariantOptionRefDto[];
}

// Thuộc tính mô tả và thông số kỹ thuật của sản phẩm.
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
  @Max(POSTGRES_INT_MAX, VALIDATION_LIMITS.max)
  @Min(0, VALIDATION_LIMITS.min)
  displayOrder?: number;

  @RawInput()
  @IfDefined()
  @IsBoolean()
  isFilterable?: boolean;
}

// Dữ liệu tạo sản phẩm, hỗ trợ sản phẩm đơn giản và có biến thể.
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
  price: number;

  @RawInput()
  @IsOptional()
  @IsProductDecimal()
  @Min(0, VALIDATION_LIMITS.min)
  compareAtPrice?: number | null;

  @RawInput()
  @IfDefined()
  @IsInt()
  @Max(POSTGRES_INT_MAX, VALIDATION_LIMITS.max)
  @Min(0, VALIDATION_LIMITS.min)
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
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductOptionDto)
  options?: CreateProductOptionDto[];

  @IfDefined()
  @IsArray()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants?: CreateProductVariantDto[];

  @IfDefined()
  @IsArray()
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => CreateProductAttributeDto)
  attributes?: CreateProductAttributeDto[];
}
