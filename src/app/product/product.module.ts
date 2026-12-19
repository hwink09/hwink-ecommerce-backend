import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Category } from '../category/entities/category.entity';
import { ProductAttribute } from './entities/product-attribute.entity';
import { ProductOptionValue } from './entities/product-option-value.entity';
import { ProductOption } from './entities/product-option.entity';
import { ProductVariant } from './entities/product-variant.entity';
import { Product } from './entities/product.entity';
import { VariantOptionValue } from './entities/variant-option-value.entity';
import { ProductSearchService } from './product-search.service';
import { ProductController } from './product.controller';
import { ProductService } from './product.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      Product,
      Category,
      ProductAttribute,
      ProductOption,
      ProductOptionValue,
      ProductVariant,
      VariantOptionValue,
    ]),
  ],
  controllers: [ProductController],
  providers: [ProductService, ProductSearchService],
  exports: [ProductService, ProductSearchService],
})
export class ProductModule {}
