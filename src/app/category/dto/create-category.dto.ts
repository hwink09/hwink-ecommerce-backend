import {
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

export class CreateCategoryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100, VALIDATION_LIMITS.maxLength)
  name: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100, VALIDATION_LIMITS.maxLength)
  slug: string;

  @IsString()
  @IsOptional()
  description?: string;

  @IsUUID()
  @IsOptional()
  parentId?: string;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsInt()
  @Min(0, VALIDATION_LIMITS.min)
  @IsOptional()
  displayOrder?: number;
}
