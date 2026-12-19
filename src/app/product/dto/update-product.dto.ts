import { PartialType } from '@nestjs/swagger';
import { CreateProductDto } from './create-product.dto';

// Dữ liệu cập nhật một phần thông tin sản phẩm.
export class UpdateProductDto extends PartialType(CreateProductDto, {
  skipNullProperties: false,
}) {}
