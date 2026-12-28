import { Column, Entity, Index, JoinColumn, ManyToOne } from 'typeorm';
import { BaseUuidEntity } from '../../../config/database/base-uuid.entity';
import { ProductVariant } from '../../product/entities/product-variant.entity';
import { Product } from '../../product/entities/product.entity';

// Chỉ một ảnh primary cho mỗi sản phẩm ở mọi thời điểm.
@Index('uq_primary_image_per_product', ['productId'], {
  unique: true,
  where: '"is_primary" = true',
})
@Entity()
export class ProductImage extends BaseUuidEntity {
  @Index()
  @Column({ type: 'uuid' })
  productId: string;

  @Index()
  @Column({ name: 'variant_id', type: 'uuid', nullable: true })
  variantId: string | null;

  // DB lưu key; public URL được SupabaseService ghép khi trả response.
  @Column({ name: 'image_key', type: 'text' })
  imageKey: string;

  @Column({ name: 'alt_text', type: 'varchar', length: 255, nullable: true })
  altText: string | null;

  @Column({ name: 'display_order', type: 'int', default: 0 })
  displayOrder: number;

  @Column({ name: 'is_primary', type: 'boolean', default: false })
  isPrimary: boolean;

  // Relations
  @ManyToOne(() => Product, (product) => product.images, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @ManyToOne(() => ProductVariant, (variant) => variant.images, {
    onDelete: 'SET NULL',
    nullable: true,
  })
  @JoinColumn({ name: 'variant_id' })
  variant: ProductVariant | null;
}
