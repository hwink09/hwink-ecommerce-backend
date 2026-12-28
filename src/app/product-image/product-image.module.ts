import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ProductVariant } from '../product/entities/product-variant.entity';
import { Product } from '../product/entities/product.entity';
import { SupabaseModule } from '../supabase/supabase.module';
import { ProductImage } from './entities/product-image.entity';
import { ProductImageController } from './product-image.controller';
import { ProductImageService } from './product-image.service';

@Module({
  // Product và ProductVariant cần được đăng ký vì service phải kiểm tra quan hệ ảnh.
  imports: [
    TypeOrmModule.forFeature([ProductImage, Product, ProductVariant]),
    SupabaseModule,
  ],
  controllers: [ProductImageController],
  providers: [ProductImageService],
})
export class ProductImageModule {}
