import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { BaseUuidEntity } from '../../../config/database/base-uuid.entity';
import { nullableDecimalColumn } from '../../../shared/utils/decimal-column.transformer';
import { ProductOption } from './product-option.entity';
import { VariantOptionValue } from './variant-option-value.entity';

// Giá trị cụ thể của tùy chọn sản phẩm.
@Index('uq_product_option_value_option_id_value', ['optionId', 'value'], {
  unique: true,
})
@Entity()
export class ProductOptionValue extends BaseUuidEntity {
  @Index()
  @Column({ type: 'uuid' })
  optionId: string;

  @Column({ type: 'varchar', length: 255 })
  value: string;

  @Column({ type: 'varchar', length: 255 })
  label: string;

  @Column(nullableDecimalColumn)
  priceModifier: number | null;

  @Column({ type: 'int', default: 0 })
  displayOrder: number;

  @Column({ type: 'jsonb', nullable: true })
  metadata: Record<string, unknown> | null;

  // Relations
  @ManyToOne(() => ProductOption, (option) => option.values, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'option_id' })
  option: ProductOption;

  @OneToMany(() => VariantOptionValue, (link) => link.optionValue)
  variantOptionValues: VariantOptionValue[];
}
