import {
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseUuidEntity } from '../../../config/database/base-uuid.entity';
import {
  decimalColumn,
  decimalColumnTransformer,
  nullableDecimalColumn,
} from '../../../shared/utils/decimal-column.transformer';
import { Category } from '../../category/entities/category.entity';
import { ProductImage } from '../../product-image/entities/product-image.entity';
import { ProductAttribute } from './product-attribute.entity';
import { ProductOption } from './product-option.entity';
import { ProductVariant } from './product-variant.entity';

// Thông tin chung và trạng thái của sản phẩm.
@Index('idx_product_featured', ['isFeatured'], {
  where:
    '"is_featured" = true AND "is_active" = true AND "deleted_at" IS NULL ',
})
@Entity()
export class Product extends BaseUuidEntity {
  @Index()
  @Column({ type: 'uuid' })
  categoryId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  shortDescription: string | null;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ type: 'varchar', length: 255, unique: true })
  slug: string;

  @Column(decimalColumn)
  price: number;

  @Column(nullableDecimalColumn)
  compareAtPrice: number | null;

  @Column({ type: 'int', default: 0 })
  stockQuantity: number;

  @Column({ type: 'varchar', length: 255, unique: true })
  sku: string;

  @Column({ type: 'boolean', default: true })
  isActive: boolean;

  @Column({ type: 'boolean', default: false })
  isFeatured: boolean;

  @Column({ type: 'boolean', default: false })
  hasVariants: boolean;

  @Column({ type: 'int', default: 0 })
  viewCount: number;

  @Column({
    type: 'decimal',
    precision: 3,
    scale: 2,
    default: 0,
    transformer: decimalColumnTransformer,
  })
  ratingAverage: number;

  @Column({ type: 'int', default: 0 })
  reviewCount: number;

  @Column(nullableDecimalColumn)
  weight: number | null;

  @DeleteDateColumn({ type: 'timestamptz', nullable: true })
  deletedAt: Date | null;

  // Relations
  @ManyToOne(() => Category)
  @JoinColumn({ name: 'category_id' })
  category: Category;

  @OneToMany(() => ProductVariant, (variant) => variant.product)
  variants: ProductVariant[];

  @OneToMany(() => ProductOption, (option) => option.product)
  options: ProductOption[];

  @OneToMany(() => ProductAttribute, (attribute) => attribute.product)
  attributes: ProductAttribute[];

  @OneToMany(() => ProductImage, (image) => image.product)
  images: ProductImage[];
}
