import { IsNumber, IsOptional, IsString, Max, Min } from 'class-validator';

export class SuggestProductDto {
  @IsString()
  query: string;

  @IsOptional()
  @IsNumber({}, { message: 'size phải là số' })
  @Min(1)
  @Max(10)
  size?: number = 5;
}
