import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

export class SuggestProductDto {
  @IsString()
  query: string;

  @IsOptional()
  @IsNumber()
  @Min(1, VALIDATION_LIMITS.min)
  @Max(10, VALIDATION_LIMITS.max)
  size?: number = 5;
}
