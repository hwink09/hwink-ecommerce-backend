import { PartialType } from '@nestjs/swagger';
import { CreateProductImageDto } from './create-product-image.dto';

// Dùng lại schema tạo để giữ validation đồng nhất; service sẽ chặn productId/imageKey khi update.
export class UpdateProductImageDto extends PartialType(CreateProductImageDto) {}
