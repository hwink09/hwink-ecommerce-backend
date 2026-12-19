import {
  IsEmail,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';
import { VALIDATION_LIMITS } from '../../../shared/constants/validation-messages';

export class SendAuthEmailDto {
  @IsEmail()
  @MaxLength(320, VALIDATION_LIMITS.maxLength)
  to: string;

  @IsString()
  @MinLength(1, VALIDATION_LIMITS.minLength)
  @MaxLength(255, VALIDATION_LIMITS.maxLength)
  name: string;

  @IsUrl({ require_tld: false })
  @MaxLength(2048, VALIDATION_LIMITS.maxLength)
  url: string;
}
