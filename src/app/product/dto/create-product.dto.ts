import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

// Giá trị của tùy chọn sản phẩm, ví dụ: Đen, Trắng, 128GB.
class CreateProductOptionValueDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  value: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  label: string;

  @IsOptional()
  @IsNumber()
  priceModifier?: number;

  @IsOptional()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  displayOrder?: number;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, unknown>;
}

// Tùy chọn sản phẩm dùng để tạo biến thể, ví dụ: màu sắc, kích thước.
export class CreateProductOptionDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(50, VALIDATION_LIMITS.maxLength)
  type?: string;

  @IsOptional()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  displayOrder?: number;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => CreateProductOptionValueDto)
  values: CreateProductOptionValueDto[];
}

// Tham chiếu đến tùy chọn và giá trị tương ứng của biến thể.
class VariantOptionRefDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  option: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  value: string;
}

// Biến thể sản phẩm với SKU, giá bán và tồn kho riêng.
export class CreateProductVariantDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  sku: string;

  @IsOptional()
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  price?: number;

  @IsOptional()
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  compareAtPrice?: number;

  @IsOptional()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  stockQuantity?: number;

  @IsOptional()
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  weight?: number;

  @IsOptional()
  @IsString()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  slug?: string;

  @IsOptional()
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
  })
  @MaxLength(1024, VALIDATION_LIMITS.maxLength)
  imageUrl?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => VariantOptionRefDto)
  optionValues: VariantOptionRefDto[];
}

// Thuộc tính mô tả và thông số kỹ thuật của sản phẩm.
export class CreateProductAttributeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  key: string;

  @IsString()
  @IsNotEmpty()
  value: string;

  @IsOptional()
  @IsString()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  group?: string;

  @IsOptional()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  displayOrder?: number;

  @IsOptional()
  @IsBoolean()
  isFilterable?: boolean;
}

// Dữ liệu tạo sản phẩm, hỗ trợ sản phẩm đơn giản và có biến thể.
export class CreateProductDto {
  @IsUUID()
  categoryId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  slug: string;

  @IsOptional()
  @IsString()
  shortDescription?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  price: number;

  @IsOptional()
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  compareAtPrice?: number;

  @IsOptional()
  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  stockQuantity?: number;

  @IsString()
  @IsNotEmpty()
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  sku: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsNumber()
  @Min(0, VALIDATION_LIMITS.min)
  weight?: number;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductOptionDto)
  options?: CreateProductOptionDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductVariantDto)
  variants?: CreateProductVariantDto[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateProductAttributeDto)
  attributes?: CreateProductAttributeDto[];
}
