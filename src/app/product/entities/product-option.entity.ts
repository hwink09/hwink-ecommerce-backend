import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseUuidEntity } from '../../../config/database/base-uuid.entity';
import { ProductOptionValue } from './product-option-value.entity';
import { Product } from './product.entity';

// Tùy chọn sản phẩm dùng để tạo biến thể.
@Index('uq_product_option_product_id_name', ['productId', 'name'], {
  unique: true,
})
@Entity()
export class ProductOption extends BaseUuidEntity {
  @Index()
  @Column({ type: 'uuid' })
  productId: string;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'varchar', length: 50, default: 'text' })
  type: string;

  // Relations
  @ManyToOne(() => Product, (product) => product.options, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'product_id' })
  product: Product;

  @OneToMany(() => ProductOptionValue, (value) => value.option)
  values: ProductOptionValue[];
}
